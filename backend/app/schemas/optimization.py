from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from app.services.optimization_service import OptimizationResult, UnplacedItemRecord


class OptimizationRequestItem(BaseModel):
    product_id: Optional[str] = None
    product_snapshot: Dict[str, Any] = Field(..., description="Snapshot of product parameters")
    requested_qty: int = Field(1, ge=1, description="Requested piece count")
    priority: int = Field(1, ge=1, le=10, description="Priority weight (1-10, higher is prioritized)")


class OptimizationSolveRequest(BaseModel):
    truck_id: Optional[str] = Field(None, description="Truck ID if fetching from master")
    truck_snapshot: Optional[Dict[str, Any]] = Field(None, description="Truck parameters snapshot")
    items: List[OptimizationRequestItem] = Field(..., min_length=1, description="List of items to pack")
    objective: str = Field("maximize_payload", description="Objective: maximize_payload, maximize_pieces, priority_weighted, balanced_cog")
    allowed_rotations: Optional[List[str]] = Field(["R0"], description="Allowed rotation codes, e.g. ['R0', 'R90']")
    time_limit_ms: Optional[float] = Field(3000.0, ge=100.0, le=10000.0, description="Search time budget in milliseconds")
    stacking_strategy: Optional[str] = Field("vertical_bundle", description="Stacking pattern: 'vertical_bundle' (stacked bundles) or 'floor_first'")
    max_bundle_width_mm: Optional[float] = Field(600.0, ge=100.0, le=2400.0, description="Max width per bundle lane before stacking upward")
