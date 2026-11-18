import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
    Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    username = Column(String(100), unique=True, index=True, nullable=False)
    display_name = Column(String(150), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="admin")
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    loading_sessions = relationship("LoadingSession", back_populates="creator")
    audit_logs = relationship("LoadingAuditLog", back_populates="user")


class Product(Base):
    __tablename__ = "products"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    sku = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    profile_type = Column(String(50), nullable=False, index=True)
    length_mm = Column(Integer, nullable=False)
    weight_per_piece_kg = Column(Float, nullable=False)
    stock_qty = Column(Integer, default=0, nullable=False)
    material_grade = Column(String(100), nullable=True)
    display_color = Column(String(30), nullable=True, default="#3b82f6")
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    profile = relationship("ProductProfile", back_populates="product", uselist=False, cascade="all, delete-orphan")


class ProductProfile(Base):
    __tablename__ = "product_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    product_id = Column(String(36), ForeignKey("products.id", ondelete="CASCADE"), unique=True, nullable=False)
    parameters = Column(JSON, nullable=False, default=dict)
    custom_cross_section = Column(JSON, nullable=True)
    geometry_schema_version = Column(String(20), default="1.0.0", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    product = relationship("Product", back_populates="profile")


class Truck(Base):
    __tablename__ = "trucks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    code = Column(String(100), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    bed_length_mm = Column(Integer, nullable=False)
    bed_width_mm = Column(Integer, nullable=False)
    usable_loading_height_mm = Column(Integer, nullable=False)
    max_payload_kg = Column(Float, nullable=False)
    tare_weight_kg = Column(Float, default=0.0, nullable=False)
    max_gross_weight_kg = Column(Float, nullable=True)
    max_front_axle_load_kg = Column(Float, nullable=True)
    max_rear_axle_load_kg = Column(Float, nullable=True)
    wheelbase_mm = Column(Integer, nullable=True)
    front_axle_position_mm = Column(Integer, nullable=True)
    rear_axle_position_mm = Column(Integer, nullable=True)
    max_front_overhang_mm = Column(Integer, nullable=True)
    max_rear_overhang_mm = Column(Integer, nullable=True)
    sidewall_height_mm = Column(Integer, nullable=True)
    configuration = Column(JSON, nullable=False, default=dict)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    loading_sessions = relationship("LoadingSession", back_populates="truck")


class LoadingSession(Base):
    __tablename__ = "loading_sessions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_number = Column(String(100), unique=True, index=True, nullable=False)
    truck_id = Column(String(36), ForeignKey("trucks.id"), nullable=False)
    mode = Column(String(50), default="manual", nullable=False)  # manual, automatic, mixed
    status = Column(String(50), default="draft", nullable=False)  # draft, validating, optimized, approved, completed, cancelled
    truck_snapshot = Column(JSON, nullable=False)
    requested_objective = Column(String(100), nullable=True)
    created_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    truck = relationship("Truck", back_populates="loading_sessions")
    creator = relationship("User", back_populates="loading_sessions")
    items = relationship("LoadingItem", back_populates="session", cascade="all, delete-orphan")
    optimization_runs = relationship("OptimizationRun", back_populates="session", cascade="all, delete-orphan")
    audit_logs = relationship("LoadingAuditLog", back_populates="session")


class LoadingItem(Base):
    __tablename__ = "loading_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(36), ForeignKey("loading_sessions.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(String(36), ForeignKey("products.id"), nullable=True)
    product_snapshot = Column(JSON, nullable=False)
    quantity = Column(Integer, default=1, nullable=False)
    position_x_mm = Column(Integer, nullable=False)
    position_y_mm = Column(Integer, nullable=False)
    position_z_mm = Column(Integer, nullable=False)
    rotation_code = Column(String(20), default="R0", nullable=False)  # R0, R90, R180, R270
    layer_index = Column(Integer, nullable=True)
    placement_group = Column(String(50), nullable=True)
    validation = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    session = relationship("LoadingSession", back_populates="items")


class OptimizationRun(Base):
    __tablename__ = "optimization_runs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(36), ForeignKey("loading_sessions.id", ondelete="CASCADE"), nullable=False)
    algorithm_name = Column(String(100), nullable=False)
    algorithm_version = Column(String(50), nullable=False)
    input_snapshot = Column(JSON, nullable=False)
    objective = Column(String(100), nullable=False)
    status = Column(String(50), default="queued", nullable=False)  # queued, running, succeeded, infeasible, failed, cancelled
    metrics = Column(JSON, nullable=False, default=dict)
    result_snapshot = Column(JSON, nullable=True)
    warnings = Column(JSON, nullable=False, default=list)
    started_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    finished_at = Column(DateTime(timezone=True), nullable=True)

    session = relationship("LoadingSession", back_populates="optimization_runs")


class LoadingAuditLog(Base):
    __tablename__ = "loading_audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    session_id = Column(String(36), ForeignKey("loading_sessions.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(String(100), nullable=False)
    details = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    session = relationship("LoadingSession", back_populates="audit_logs")
    user = relationship("User", back_populates="audit_logs")

