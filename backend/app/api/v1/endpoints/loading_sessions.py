from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.loading_session import (
    LoadingSessionCreate,
    LoadingSessionResponse,
    LoadingSessionDetailResponse,
    LoadingItemCreate,
    LoadingItemResponse,
    BatchItemsReplaceRequest,
    FullValidationReport,
)
from app.services import session_service
from app.services.calculation_service import calculate_session_metrics

router = APIRouter()


def serialize_session(session, include_report: bool = False, db: Optional[Session] = None) -> LoadingSessionDetailResponse:
    truck_data = session.truck_snapshot or {}
    items_data = [session_service.serialize_item_for_calc(it) for it in session.items]
    metrics = calculate_session_metrics(truck_data, items_data)

    validation_report = None
    if include_report:
        from app.services.calculation_service import validate_loading_session
        validation_report = validate_loading_session(truck_data, items_data)

    item_responses = [
        LoadingItemResponse(
            id=it.id,
            session_id=it.session_id,
            product_id=it.product_id,
            product_snapshot=it.product_snapshot or {},
            quantity=it.quantity,
            position_x_mm=it.position_x_mm,
            position_y_mm=it.position_y_mm,
            position_z_mm=it.position_z_mm,
            rotation_code=it.rotation_code,
            layer_index=it.layer_index,
            placement_group=it.placement_group,
            validation=it.validation or {},
            created_at=it.created_at,
            updated_at=it.updated_at,
        )
        for it in session.items
    ]

    return LoadingSessionDetailResponse(
        id=session.id,
        session_number=session.session_number,
        truck_id=session.truck_id,
        mode=session.mode,
        status=session.status,
        truck_snapshot=truck_data,
        requested_objective=session.requested_objective,
        created_by=session.created_by,
        created_at=session.created_at,
        updated_at=session.updated_at,
        completed_at=session.completed_at,
        items=item_responses,
        metrics=metrics,
        validation_report=validation_report,
    )


@router.get("", response_model=List[LoadingSessionResponse], summary="List Loading Sessions")
def list_sessions(
    status: Optional[str] = Query(None, description="Filter by status (draft, completed, etc.)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    sessions = session_service.list_sessions(db, status_filter=status, skip=skip, limit=limit)
    return [serialize_session(s) for s in sessions]


@router.post("", response_model=LoadingSessionDetailResponse, status_code=status.HTTP_201_CREATED, summary="Create Loading Session")
def create_session(
    session_in: LoadingSessionCreate,
    db: Session = Depends(get_db),
):
    session = session_service.create_session(db, session_in)
    return serialize_session(session, include_report=True)


@router.get("/{session_id}", response_model=LoadingSessionDetailResponse, summary="Get Loading Session Details")
def get_session(
    session_id: str,
    db: Session = Depends(get_db),
):
    session = session_service.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Loading session with ID '{session_id}' not found."
        )
    return serialize_session(session, include_report=True)


@router.put("/{session_id}/items", response_model=LoadingSessionDetailResponse, summary="Replace All Items in Session")
def replace_session_items(
    session_id: str,
    payload: BatchItemsReplaceRequest,
    db: Session = Depends(get_db),
):
    session = session_service.replace_session_items(db, session_id, payload.items)
    return serialize_session(session, include_report=True)


@router.post("/{session_id}/items", response_model=LoadingItemResponse, status_code=status.HTTP_201_CREATED, summary="Add Single Item to Session")
def add_item(
    session_id: str,
    item_in: LoadingItemCreate,
    db: Session = Depends(get_db),
):
    item = session_service.add_session_item(db, session_id, item_in)
    return LoadingItemResponse(
        id=item.id,
        session_id=item.session_id,
        product_id=item.product_id,
        product_snapshot=item.product_snapshot or {},
        quantity=item.quantity,
        position_x_mm=item.position_x_mm,
        position_y_mm=item.position_y_mm,
        position_z_mm=item.position_z_mm,
        rotation_code=item.rotation_code,
        layer_index=item.layer_index,
        placement_group=item.placement_group,
        validation=item.validation or {},
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.delete("/{session_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete Item from Session")
def delete_item(
    session_id: str,
    item_id: str,
    db: Session = Depends(get_db),
):
    session_service.delete_session_item(db, session_id, item_id)
    return None


@router.post("/{session_id}/validate", response_model=FullValidationReport, summary="Validate Session Placements")
def validate_session(
    session_id: str,
    db: Session = Depends(get_db),
):
    return session_service.validate_session(db, session_id)


@router.post("/{session_id}/complete", response_model=LoadingSessionDetailResponse, summary="Finalize Loading Session")
def complete_session(
    session_id: str,
    db: Session = Depends(get_db),
):
    session = session_service.complete_session(db, session_id)
    return serialize_session(session, include_report=True)
