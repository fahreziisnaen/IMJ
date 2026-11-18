import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.entities import LoadingSession, LoadingItem, Truck, Product, LoadingAuditLog, utc_now
from app.schemas.loading_session import (
    LoadingSessionCreate,
    LoadingSessionUpdate,
    LoadingItemCreate,
    BatchItemsReplaceRequest,
)
from app.services.calculation_service import (
    calculate_session_metrics,
    validate_loading_session,
    FullValidationReport,
    SessionMetrics,
)


def generate_session_number() -> str:
    now_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    short_uuid = uuid.uuid4().hex[:6].upper()
    return f"LS-{now_str}-{short_uuid}"


def build_truck_snapshot(truck: Truck) -> Dict[str, Any]:
    return {
        "id": truck.id,
        "code": truck.code,
        "name": truck.name,
        "bed_length_mm": truck.bed_length_mm,
        "bed_width_mm": truck.bed_width_mm,
        "usable_loading_height_mm": truck.usable_loading_height_mm,
        "max_payload_kg": truck.max_payload_kg,
        "tare_weight_kg": truck.tare_weight_kg,
        "max_gross_weight_kg": truck.max_gross_weight_kg,
        "max_front_axle_load_kg": truck.max_front_axle_load_kg,
        "max_rear_axle_load_kg": truck.max_rear_axle_load_kg,
        "wheelbase_mm": truck.wheelbase_mm,
        "front_axle_position_mm": truck.front_axle_position_mm,
        "rear_axle_position_mm": truck.rear_axle_position_mm,
        "max_front_overhang_mm": truck.max_front_overhang_mm,
        "max_rear_overhang_mm": truck.max_rear_overhang_mm,
        "sidewall_height_mm": truck.sidewall_height_mm,
        "configuration": truck.configuration or {},
    }


def serialize_item_for_calc(item: LoadingItem) -> Dict[str, Any]:
    return {
        "id": item.id,
        "product_id": item.product_id,
        "product_snapshot": item.product_snapshot or {},
        "quantity": item.quantity,
        "position_x_mm": item.position_x_mm,
        "position_y_mm": item.position_y_mm,
        "position_z_mm": item.position_z_mm,
        "rotation_code": item.rotation_code,
        "layer_index": item.layer_index,
        "placement_group": item.placement_group,
    }


def create_session(db: Session, session_in: LoadingSessionCreate) -> LoadingSession:
    truck = db.query(Truck).filter(Truck.id == session_in.truck_id, Truck.deleted_at.is_(None)).first()
    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Truck with ID '{session_in.truck_id}' not found or inactive."
        )

    truck_snap = build_truck_snapshot(truck)
    session_num = generate_session_number()

    session = LoadingSession(
        session_number=session_num,
        truck_id=truck.id,
        mode=session_in.mode or "manual",
        status="draft",
        truck_snapshot=truck_snap,
        requested_objective=session_in.requested_objective,
    )
    db.add(session)
    db.flush()

    if session_in.items:
        for it in session_in.items:
            db_item = LoadingItem(
                session_id=session.id,
                product_id=it.product_id,
                product_snapshot=it.product_snapshot,
                quantity=it.quantity,
                position_x_mm=it.position_x_mm,
                position_y_mm=it.position_y_mm,
                position_z_mm=it.position_z_mm,
                rotation_code=it.rotation_code,
                layer_index=it.layer_index,
                placement_group=it.placement_group,
                validation=it.validation or {},
            )
            db.add(db_item)

    audit = LoadingAuditLog(
        session_id=session.id,
        action="SESSION_CREATED",
        entity_type="loading_session",
        entity_id=session.id,
        details={"session_number": session.session_number, "mode": session.mode, "items_count": len(session_in.items or [])},
    )
    db.add(audit)

    db.commit()
    db.refresh(session)
    return session


def get_session(db: Session, session_id: str) -> Optional[LoadingSession]:
    return db.query(LoadingSession).filter(LoadingSession.id == session_id).first()


def list_sessions(db: Session, status_filter: Optional[str] = None, skip: int = 0, limit: int = 50) -> List[LoadingSession]:
    q = db.query(LoadingSession)
    if status_filter:
        q = q.filter(LoadingSession.status == status_filter)
    return q.order_by(LoadingSession.created_at.desc()).offset(skip).limit(limit).all()


def replace_session_items(db: Session, session_id: str, items_in: List[LoadingItemCreate]) -> LoadingSession:
    session = get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    # Delete existing items
    db.query(LoadingItem).filter(LoadingItem.session_id == session.id).delete()

    for it in items_in:
        db_item = LoadingItem(
            session_id=session.id,
            product_id=it.product_id,
            product_snapshot=it.product_snapshot,
            quantity=it.quantity,
            position_x_mm=it.position_x_mm,
            position_y_mm=it.position_y_mm,
            position_z_mm=it.position_z_mm,
            rotation_code=it.rotation_code,
            layer_index=it.layer_index,
            placement_group=it.placement_group,
            validation=it.validation or {},
        )
        db.add(db_item)

    audit = LoadingAuditLog(
        session_id=session.id,
        action="ITEMS_REPLACED",
        entity_type="loading_session",
        entity_id=session.id,
        details={"items_count": len(items_in)},
    )
    db.add(audit)

    session.updated_at = utc_now()
    db.commit()
    db.refresh(session)
    return session


def add_session_item(db: Session, session_id: str, item_in: LoadingItemCreate) -> LoadingItem:
    session = get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    db_item = LoadingItem(
        session_id=session.id,
        product_id=item_in.product_id,
        product_snapshot=item_in.product_snapshot,
        quantity=item_in.quantity,
        position_x_mm=item_in.position_x_mm,
        position_y_mm=item_in.position_y_mm,
        position_z_mm=item_in.position_z_mm,
        rotation_code=item_in.rotation_code,
        layer_index=item_in.layer_index,
        placement_group=item_in.placement_group,
        validation=item_in.validation or {},
    )
    db.add(db_item)
    session.updated_at = utc_now()
    db.commit()
    db.refresh(db_item)
    return db_item


def delete_session_item(db: Session, session_id: str, item_id: str) -> bool:
    item = db.query(LoadingItem).filter(
        LoadingItem.session_id == session_id,
        LoadingItem.id == item_id
    ).first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading item with ID '{item_id}' not found in session '{session_id}'."
        )
    db.delete(item)
    db.commit()
    return True


def validate_session(db: Session, session_id: str) -> FullValidationReport:
    session = get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    truck_data = session.truck_snapshot or {}
    items_data = [serialize_item_for_calc(it) for it in session.items]
    return validate_loading_session(truck_data, items_data)


def complete_session(db: Session, session_id: str) -> LoadingSession:
    session = get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )

    report = validate_session(db, session_id)
    if not report.is_overall_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session cannot be completed because it has unresolved validation violations (e.g. boundary violations or collisions)."
        )

    # Check inventory and decrement
    # Aggregate required piece count per product
    sku_usage: Dict[str, int] = {}
    for it in session.items:
        if it.product_id:
            sku_usage[it.product_id] = sku_usage.get(it.product_id, 0) + it.quantity

    for pid, required_qty in sku_usage.items():
        product = db.query(Product).filter(Product.id == pid).first()
        if product:
            if product.stock_qty < required_qty:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient inventory for product '{product.name}' (SKU: {product.sku}). Required: {required_qty}, Available: {product.stock_qty}."
                )
            product.stock_qty -= required_qty

    session.status = "completed"
    session.completed_at = utc_now()
    session.updated_at = utc_now()

    audit = LoadingAuditLog(
        session_id=session.id,
        action="SESSION_COMPLETED",
        entity_type="loading_session",
        entity_id=session.id,
        details={"status": "completed", "total_mass_kg": report.metrics.total_cargo_mass_kg, "pieces": report.metrics.total_pieces},
    )
    db.add(audit)

    db.commit()
    db.refresh(session)
    return session
