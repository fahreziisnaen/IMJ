from typing import Optional, Dict, Any
from pydantic import BaseModel, Field, model_validator


class TruckBase(BaseModel):
    code: str = Field(..., min_length=2, max_length=100, description="Unique truck code/plate, e.g. TRK-TRONTON-12M")
    name: str = Field(..., min_length=2, max_length=200, description="Descriptive name, e.g. Tronton Flatbed 12m")
    bed_length_mm: int = Field(..., gt=0, description="Usable bed length in millimeters")
    bed_width_mm: int = Field(..., gt=0, description="Usable bed width in millimeters")
    usable_loading_height_mm: int = Field(..., gt=0, description="Maximum usable loading height in millimeters")
    max_payload_kg: float = Field(..., gt=0, description="Maximum cargo payload limit in kilograms")
    tare_weight_kg: float = Field(0.0, ge=0, description="Empty vehicle tare weight in kilograms")
    max_gross_weight_kg: Optional[float] = Field(None, gt=0, description="Maximum gross vehicle weight limit (GVW/JBI)")
    max_front_axle_load_kg: Optional[float] = Field(None, gt=0, description="Maximum front axle load rating")
    max_rear_axle_load_kg: Optional[float] = Field(None, gt=0, description="Maximum rear axle load rating")
    wheelbase_mm: Optional[int] = Field(None, gt=0, description="Wheelbase in millimeters")
    front_axle_position_mm: Optional[int] = Field(None, ge=0, description="Distance from bed front to front axle in mm")
    rear_axle_position_mm: Optional[int] = Field(None, ge=0, description="Distance from bed front to rear axle in mm")
    max_front_overhang_mm: Optional[int] = Field(None, ge=0, description="Allowed front overhang in mm")
    max_rear_overhang_mm: Optional[int] = Field(None, ge=0, description="Allowed rear overhang in mm")
    sidewall_height_mm: Optional[int] = Field(None, ge=0, description="Sidewall / guard rail height in mm")
    configuration: Dict[str, Any] = Field(default_factory=dict, description="Additional custom configuration metadata")
    is_active: bool = Field(True, description="Whether truck configuration is active")


class TruckCreate(TruckBase):
    @model_validator(mode="after")
    def validate_gross_weight(self) -> "TruckCreate":
        if self.max_gross_weight_kg is not None:
            min_possible_gross = self.tare_weight_kg + self.max_payload_kg
            if self.max_gross_weight_kg < min_possible_gross:
                raise ValueError(
                    f"Max gross weight ({self.max_gross_weight_kg} kg) cannot be less than tare weight ({self.tare_weight_kg} kg) + max payload ({self.max_payload_kg} kg) = {min_possible_gross} kg"
                )
        return self


class TruckUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    bed_length_mm: Optional[int] = Field(None, gt=0)
    bed_width_mm: Optional[int] = Field(None, gt=0)
    usable_loading_height_mm: Optional[int] = Field(None, gt=0)
    max_payload_kg: Optional[float] = Field(None, gt=0)
    tare_weight_kg: Optional[float] = Field(None, ge=0)
    max_gross_weight_kg: Optional[float] = Field(None, gt=0)
    max_front_axle_load_kg: Optional[float] = None
    max_rear_axle_load_kg: Optional[float] = None
    wheelbase_mm: Optional[int] = None
    front_axle_position_mm: Optional[int] = None
    rear_axle_position_mm: Optional[int] = None
    max_front_overhang_mm: Optional[int] = None
    max_rear_overhang_mm: Optional[int] = None
    sidewall_height_mm: Optional[int] = None
    configuration: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None

    @model_validator(mode="after")
    def validate_gross_weight_update(self) -> "TruckUpdate":
        if self.max_gross_weight_kg is not None and self.tare_weight_kg is not None and self.max_payload_kg is not None:
            min_possible = self.tare_weight_kg + self.max_payload_kg
            if self.max_gross_weight_kg < min_possible:
                raise ValueError(
                    f"Max gross weight cannot be less than tare weight + max payload ({min_possible} kg)"
                )
        return self


class TruckResponse(TruckBase):
    id: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}

