from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from app.services.calculation_service import (
    FullValidationReport,
    SessionMetrics,
    ValidationCheckResult,
    CenterOfGravity,
    BoundingBox3D,
)


class LoadingItemBase(BaseModel):
    product_id: Optional[str] = Field(None, description="Reference product ID if linked to product master")
    product_snapshot: Dict[str, Any] = Field(..., description="Immutable snapshot of product dimensions and mass")
    quantity: int = Field(1, ge=1, description="Quantity of piece")
    position_x_mm: int = Field(..., ge=0, description="Placement X coordinate in mm from front-left floor")
    position_y_mm: int = Field(..., ge=0, description="Placement Y coordinate in mm from front-left floor")
    position_z_mm: int = Field(..., ge=0, description="Placement Z coordinate in mm from floor")
    rotation_code: str = Field("R0", description="Rotation code: R0, R90, R180, R270")
    layer_index: Optional[int] = Field(None, ge=0, description="Vertical layer tier index")
    placement_group: Optional[str] = Field(None, description="Optional bundle/group identifier")
    validation: Dict[str, Any] = Field(default_factory=dict, description="Item-level collision or validation metadata")


class LoadingItemCreate(LoadingItemBase):
    pass


class LoadingItemResponse(LoadingItemBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: str
    created_at: datetime
    updated_at: datetime


class LoadingSessionCreate(BaseModel):
    truck_id: str = Field(..., description="Target truck master ID")
    mode: str = Field("manual", description="Session loading mode: manual, automatic, or mixed")
    requested_objective: Optional[str] = Field(None, description="Optimization objective if applicable")
    items: Optional[List[LoadingItemCreate]] = Field(default_factory=list, description="Initial placed items")


class LoadingSessionUpdate(BaseModel):
    mode: Optional[str] = None
    status: Optional[str] = None
    requested_objective: Optional[str] = None
    items: Optional[List[LoadingItemCreate]] = None


class BatchItemsReplaceRequest(BaseModel):
    items: List[LoadingItemCreate] = Field(..., description="Full replacement list of placed items")


class LoadingSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_number: str
    truck_id: str
    mode: str
    status: str
    truck_snapshot: Dict[str, Any]
    requested_objective: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    items: List[LoadingItemResponse] = Field(default_factory=list)
    metrics: Optional[SessionMetrics] = None


class LoadingSessionDetailResponse(LoadingSessionResponse):
    validation_report: Optional[FullValidationReport] = None


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: Optional[str] = None
    user_id: Optional[str] = None
    action: str
    entity_type: str
    entity_id: str
    details: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
