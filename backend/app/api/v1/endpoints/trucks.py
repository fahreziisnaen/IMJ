from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.truck import TruckCreate, TruckUpdate, TruckResponse
from app.services import truck_service

router = APIRouter()


def serialize_truck(truck) -> TruckResponse:
    return TruckResponse(
        id=truck.id,
        code=truck.code,
        name=truck.name,
        bed_length_mm=truck.bed_length_mm,
        bed_width_mm=truck.bed_width_mm,
        usable_loading_height_mm=truck.usable_loading_height_mm,
        max_payload_kg=truck.max_payload_kg,
        tare_weight_kg=truck.tare_weight_kg,
        max_gross_weight_kg=truck.max_gross_weight_kg,
        max_front_axle_load_kg=truck.max_front_axle_load_kg,
        max_rear_axle_load_kg=truck.max_rear_axle_load_kg,
        wheelbase_mm=truck.wheelbase_mm,
        front_axle_position_mm=truck.front_axle_position_mm,
        rear_axle_position_mm=truck.rear_axle_position_mm,
        max_front_overhang_mm=truck.max_front_overhang_mm,
        max_rear_overhang_mm=truck.max_rear_overhang_mm,
        sidewall_height_mm=truck.sidewall_height_mm,
        configuration=truck.configuration or {},
        is_active=truck.is_active,
        created_at=truck.created_at.isoformat() if truck.created_at else "",
        updated_at=truck.updated_at.isoformat() if truck.updated_at else "",
    )


@router.get("", response_model=List[TruckResponse], summary="List Custom Trucks")
def list_trucks(
    include_inactive: bool = Query(False, description="Include inactive/deleted trucks"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    trucks = truck_service.get_trucks(db, include_inactive=include_inactive, skip=skip, limit=limit)
    return [serialize_truck(t) for t in trucks]


@router.post("", response_model=TruckResponse, status_code=status.HTTP_201_CREATED, summary="Create Custom Truck")
def create_truck(
    truck_in: TruckCreate,
    db: Session = Depends(get_db),
):
    try:
        truck = truck_service.create_truck(db, truck_in)
        return serialize_truck(truck)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT if "already exists" in str(exc) else status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )


@router.get("/{truck_id}", response_model=TruckResponse, summary="Get Truck Details")
def get_truck(
    truck_id: str,
    db: Session = Depends(get_db),
):
    truck = truck_service.get_truck_by_id(db, truck_id)
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    return serialize_truck(truck)


@router.patch("/{truck_id}", response_model=TruckResponse, summary="Update Truck")
def update_truck(
    truck_id: str,
    truck_in: TruckUpdate,
    db: Session = Depends(get_db),
):
    truck = truck_service.update_truck(db, truck_id, truck_in)
    if not truck:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    return serialize_truck(truck)


@router.delete("/{truck_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Soft Delete Truck")
def delete_truck(
    truck_id: str,
    db: Session = Depends(get_db),
):
    success = truck_service.delete_truck(db, truck_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")
    return None

