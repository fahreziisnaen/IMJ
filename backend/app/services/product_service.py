from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select, and_
from app.models.entities import Product, ProductProfile
from app.schemas.product import ProductCreate, ProductUpdate


def get_products(
    db: Session,
    search: Optional[str] = None,
    profile_type: Optional[str] = None,
    include_inactive: bool = False,
    skip: int = 0,
    limit: int = 100,
) -> List[Product]:
    query = db.query(Product).filter(Product.deleted_at.is_(None))
    if not include_inactive:
        query = query.filter(Product.is_active.is_(True))
    if profile_type:
        query = query.filter(Product.profile_type == profile_type)
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Product.name.ilike(search_term)) | (Product.sku.ilike(search_term))
        )
    return query.offset(skip).limit(limit).all()


def get_product_by_id(db: Session, product_id: str) -> Optional[Product]:
    return db.query(Product).filter(
        Product.id == product_id, Product.deleted_at.is_(None)
    ).first()


def get_product_by_sku(db: Session, sku: str) -> Optional[Product]:
    return db.query(Product).filter(
        Product.sku == sku, Product.deleted_at.is_(None)
    ).first()


def create_product(db: Session, product_in: ProductCreate) -> Product:
    # Check duplicate SKU
    existing = get_product_by_sku(db, product_in.sku)
    if existing:
        raise ValueError(f"Product with SKU '{product_in.sku}' already exists.")

    product = Product(
        sku=product_in.sku,
        name=product_in.name,
        profile_type=product_in.profile_type,
        length_mm=product_in.length_mm,
        weight_per_piece_kg=product_in.weight_per_piece_kg,
        stock_qty=product_in.stock_qty,
        material_grade=product_in.material_grade,
        display_color=product_in.display_color,
        is_active=product_in.is_active,
    )
    db.add(product)
    db.flush()

    # Create associated ProductProfile record for geometry parameters
    profile = ProductProfile(
        product_id=product.id,
        parameters=product_in.profile_parameters,
    )
    db.add(profile)
    db.commit()
    db.refresh(product)
    return product


def update_product(db: Session, product_id: str, product_in: ProductUpdate) -> Optional[Product]:
    product = get_product_by_id(db, product_id)
    if not product:
        return None

    update_data = product_in.model_dump(exclude_unset=True)
    if "profile_parameters" in update_data:
        params = update_data.pop("profile_parameters")
        if product.profile:
            product.profile.parameters = params
        else:
            profile = ProductProfile(product_id=product.id, parameters=params)
            db.add(profile)

    for field, val in update_data.items():
        setattr(product, field, val)

    product.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(product)
    return product


def delete_product(db: Session, product_id: str) -> bool:
    product = get_product_by_id(db, product_id)
    if not product:
        return False
    # Soft delete
    product.deleted_at = datetime.now(timezone.utc)
    product.is_active = False
    db.commit()
    return True


def seed_default_products(db: Session):
    """Seed initial demonstration products if table is empty"""
    count = db.query(Product).count()
    if count > 0:
        return

    default_products = [
        ProductCreate(
            sku="RHS-505023",
            name="RHS 50x50x2.3",
            profile_type="RHS",
            length_mm=6000,
            weight_per_piece_kg=14.2,
            stock_qty=120,
            material_grade="SS400",
            display_color="#3b82f6",
            profile_parameters={"width_mm": 50, "height_mm": 50, "thickness_mm": 2.3},
        ),
        ProductCreate(
            sku="RHS-757523",
            name="RHS 75x75x2.3",
            profile_type="RHS",
            length_mm=6000,
            weight_per_piece_kg=20.5,
            stock_qty=80,
            material_grade="SS400",
            display_color="#60a5fa",
            profile_parameters={"width_mm": 75, "height_mm": 75, "thickness_mm": 2.3},
        ),
        ProductCreate(
            sku="WF-1507557",
            name="WF 150x75x5x7",
            profile_type="WF",
            length_mm=12000,
            weight_per_piece_kg=95.0,
            stock_qty=60,
            material_grade="SS400",
            display_color="#f97316",
            profile_parameters={"depth_mm": 150, "width_mm": 75, "web_thickness_mm": 5.0, "flange_thickness_mm": 7.0},
        ),
        ProductCreate(
            sku="ANG-40404",
            name="Angle 40x40x4",
            profile_type="ANGLE",
            length_mm=6000,
            weight_per_piece_kg=11.6,
            stock_qty=200,
            material_grade="SS400",
            display_color="#a855f7",
            profile_parameters={"leg_a_mm": 40, "leg_b_mm": 40, "thickness_mm": 4.0},
        ),
        ProductCreate(
            sku="FLT-506",
            name="Flat Bar 50x6",
            profile_type="FLAT_BAR",
            length_mm=6000,
            weight_per_piece_kg=23.5,
            stock_qty=150,
            material_grade="SS400",
            display_color="#10b981",
            profile_parameters={"width_mm": 50, "thickness_mm": 6.0},
        ),
        ProductCreate(
            sku="RND-16",
            name="Round Bar Ø16",
            profile_type="ROUND_BAR",
            length_mm=6000,
            weight_per_piece_kg=14.2,
            stock_qty=300,
            material_grade="BJTP 280",
            display_color="#94a3b8",
            profile_parameters={"diameter_mm": 16.0},
        ),
    ]

    for p in default_products:
        create_product(db, p)

