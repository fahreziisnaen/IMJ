from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse
from app.services import product_service

router = APIRouter()


def serialize_product(product) -> ProductResponse:
    params = product.profile.parameters if product.profile else {}
    return ProductResponse(
        id=product.id,
        sku=product.sku,
        name=product.name,
        profile_type=product.profile_type,
        length_mm=product.length_mm,
        weight_per_piece_kg=product.weight_per_piece_kg,
        stock_qty=product.stock_qty,
        material_grade=product.material_grade,
        display_color=product.display_color,
        is_active=product.is_active,
        profile_parameters=params,
        created_at=product.created_at.isoformat() if product.created_at else "",
        updated_at=product.updated_at.isoformat() if product.updated_at else "",
    )


@router.get("", response_model=List[ProductResponse], summary="List Steel Products")
def list_products(
    search: Optional[str] = Query(None, description="Search by SKU or name"),
    profile_type: Optional[str] = Query(None, description="Filter by profile category"),
    include_inactive: bool = Query(False, description="Include soft-deleted or inactive items"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    products = product_service.get_products(
        db, search=search, profile_type=profile_type, include_inactive=include_inactive, skip=skip, limit=limit
    )
    return [serialize_product(p) for p in products]


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED, summary="Create Steel Product")
def create_product(
    product_in: ProductCreate,
    db: Session = Depends(get_db),
):
    try:
        product = product_service.create_product(db, product_in)
        return serialize_product(product)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT if "already exists" in str(exc) else status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        )


@router.get("/{product_id}", response_model=ProductResponse, summary="Get Product Details")
def get_product(
    product_id: str,
    db: Session = Depends(get_db),
):
    product = product_service.get_product_by_id(db, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return serialize_product(product)


@router.patch("/{product_id}", response_model=ProductResponse, summary="Update Product")
def update_product(
    product_id: str,
    product_in: ProductUpdate,
    db: Session = Depends(get_db),
):
    product = product_service.update_product(db, product_id, product_in)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return serialize_product(product)


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Soft Delete Product")
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
):
    success = product_service.delete_product(db, product_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return None

