from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.entities import Truck
from app.schemas.truck import TruckCreate, TruckUpdate


def get_trucks(
    db: Session,
    include_inactive: bool = False,
    skip: int = 0,
    limit: int = 100,
) -> List[Truck]:
    query = db.query(Truck).filter(Truck.deleted_at.is_(None))
    if not include_inactive:
        query = query.filter(Truck.is_active.is_(True))
    return query.offset(skip).limit(limit).all()


def get_truck_by_id(db: Session, truck_id: str) -> Optional[Truck]:
    return db.query(Truck).filter(
        Truck.id == truck_id, Truck.deleted_at.is_(None)
    ).first()


def get_truck_by_code(db: Session, code: str) -> Optional[Truck]:
    return db.query(Truck).filter(
        Truck.code == code, Truck.deleted_at.is_(None)
    ).first()


def create_truck(db: Session, truck_in: TruckCreate) -> Truck:
    existing = get_truck_by_code(db, truck_in.code)
    if existing:
        raise ValueError(f"Truck with code '{truck_in.code}' already exists.")

    truck = Truck(
        code=truck_in.code,
        name=truck_in.name,
        bed_length_mm=truck_in.bed_length_mm,
        bed_width_mm=truck_in.bed_width_mm,
        usable_loading_height_mm=truck_in.usable_loading_height_mm,
        max_payload_kg=truck_in.max_payload_kg,
        tare_weight_kg=truck_in.tare_weight_kg,
        max_gross_weight_kg=truck_in.max_gross_weight_kg,
        max_front_axle_load_kg=truck_in.max_front_axle_load_kg,
        max_rear_axle_load_kg=truck_in.max_rear_axle_load_kg,
        wheelbase_mm=truck_in.wheelbase_mm,
        front_axle_position_mm=truck_in.front_axle_position_mm,
        rear_axle_position_mm=truck_in.rear_axle_position_mm,
        max_front_overhang_mm=truck_in.max_front_overhang_mm,
        max_rear_overhang_mm=truck_in.max_rear_overhang_mm,
        sidewall_height_mm=truck_in.sidewall_height_mm,
        configuration=truck_in.configuration,
        is_active=truck_in.is_active,
    )
    db.add(truck)
    db.commit()
    db.refresh(truck)
    return truck


def update_truck(db: Session, truck_id: str, truck_in: TruckUpdate) -> Optional[Truck]:
    truck = get_truck_by_id(db, truck_id)
    if not truck:
        return None

    update_data = truck_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(truck, field, val)

    truck.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(truck)
    return truck


def delete_truck(db: Session, truck_id: str) -> bool:
    truck = get_truck_by_id(db, truck_id)
    if not truck:
        return False
    # Soft delete
    truck.deleted_at = datetime.now(timezone.utc)
    truck.is_active = False
    db.commit()
    return True


def seed_default_trucks(db: Session):
    """Seed initial standard trucks if table is empty"""
    count = db.query(Truck).count()
    if count > 0:
        return

    default_trucks = [
        TruckCreate(
            code="TRK-TRONTON-12M",
            name="Custom Truck (Tronton 12m)",
            bed_length_mm=12000,
            bed_width_mm=2400,
            usable_loading_height_mm=2600,
            max_payload_kg=13000.0,
            tare_weight_kg=8500.0,
            max_gross_weight_kg=24000.0,
            wheelbase_mm=5400,
            sidewall_height_mm=400,
            configuration={"type": "flatbed_tronton", "deck_material": "steel_checkered"},
        ),
        TruckCreate(
            code="TRK-CDD-6M",
            name="Colt Diesel Double (CDD 6m)",
            bed_length_mm=6085,
            bed_width_mm=2155,
            usable_loading_height_mm=2120,
            max_payload_kg=5000.0,
            tare_weight_kg=3300.0,
            max_gross_weight_kg=8300.0,
            wheelbase_mm=4660,
            sidewall_height_mm=390,
            configuration={"type": "flatbed_cdd", "deck_material": "wood_reinforced"},
        ),
    ]

    for t in default_trucks:
        create_truck(db, t)

