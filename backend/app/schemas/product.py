from typing import Optional, List, Dict, Any, Union, Tuple
from pydantic import BaseModel, Field, model_validator


# Profile parameter schemas with strict geometric validation
class SHSParameters(BaseModel):
    width_mm: float = Field(..., gt=0, description="Outer width and height in mm")
    thickness_mm: float = Field(..., gt=0, description="Wall thickness in mm")

    @model_validator(mode="after")
    def validate_thickness(self) -> "SHSParameters":
        if self.thickness_mm * 2 >= self.width_mm:
            raise ValueError(f"Wall thickness ({self.thickness_mm} mm) * 2 must be less than outer width ({self.width_mm} mm)")
        return self


class RHSParameters(BaseModel):
    width_mm: float = Field(..., gt=0, description="Outer width in mm")
    height_mm: float = Field(..., gt=0, description="Outer height in mm")
    thickness_mm: float = Field(..., gt=0, description="Wall thickness in mm")

    @model_validator(mode="after")
    def validate_thickness(self) -> "RHSParameters":
        min_dim = min(self.width_mm, self.height_mm)
        if self.thickness_mm * 2 >= min_dim:
            raise ValueError(f"Wall thickness ({self.thickness_mm} mm) * 2 must be less than smallest outer dimension ({min_dim} mm)")
        return self


class WFParameters(BaseModel):
    depth_mm: float = Field(..., gt=0, description="Total beam height / depth in mm")
    width_mm: float = Field(..., gt=0, description="Flange width in mm")
    web_thickness_mm: float = Field(..., gt=0, description="Web thickness in mm")
    flange_thickness_mm: float = Field(..., gt=0, description="Flange thickness in mm")

    @model_validator(mode="after")
    def validate_dimensions(self) -> "WFParameters":
        if self.flange_thickness_mm * 2 >= self.depth_mm:
            raise ValueError(f"Flange thickness * 2 ({self.flange_thickness_mm * 2} mm) must be less than total depth ({self.depth_mm} mm)")
        if self.web_thickness_mm >= self.width_mm:
            raise ValueError(f"Web thickness ({self.web_thickness_mm} mm) must be less than flange width ({self.width_mm} mm)")
        return self


class IBeamParameters(BaseModel):
    depth_mm: float = Field(..., gt=0, description="Total beam height in mm")
    width_mm: float = Field(..., gt=0, description="Flange width in mm")
    web_thickness_mm: float = Field(..., gt=0, description="Web thickness in mm")
    flange_thickness_mm: float = Field(..., gt=0, description="Flange thickness in mm")

    @model_validator(mode="after")
    def validate_dimensions(self) -> "IBeamParameters":
        if self.flange_thickness_mm * 2 >= self.depth_mm:
            raise ValueError(f"Flange thickness * 2 must be less than total depth")
        if self.web_thickness_mm >= self.width_mm:
            raise ValueError(f"Web thickness must be less than flange width")
        return self


class AngleParameters(BaseModel):
    leg_a_mm: float = Field(..., gt=0, description="Length of first leg in mm")
    leg_b_mm: float = Field(..., gt=0, description="Length of second leg in mm")
    thickness_mm: float = Field(..., gt=0, description="Leg thickness in mm")

    @model_validator(mode="after")
    def validate_thickness(self) -> "AngleParameters":
        min_leg = min(self.leg_a_mm, self.leg_b_mm)
        if self.thickness_mm >= min_leg:
            raise ValueError(f"Thickness ({self.thickness_mm} mm) must be less than shortest leg ({min_leg} mm)")
        return self


class ChannelParameters(BaseModel):
    depth_mm: float = Field(..., gt=0, description="Channel depth / web height in mm")
    flange_width_mm: float = Field(..., gt=0, description="Flange width in mm")
    web_thickness_mm: float = Field(..., gt=0, description="Web thickness in mm")
    flange_thickness_mm: float = Field(..., gt=0, description="Flange thickness in mm")
    lip_length_mm: Optional[float] = Field(None, ge=0, description="Lip length for CNP channels in mm")

    @model_validator(mode="after")
    def validate_channel(self) -> "ChannelParameters":
        if self.flange_thickness_mm * 2 >= self.depth_mm:
            raise ValueError("Flange thickness * 2 must be less than channel depth")
        if self.web_thickness_mm >= self.flange_width_mm:
            raise ValueError("Web thickness must be less than flange width")
        return self


class FlatBarParameters(BaseModel):
    width_mm: float = Field(..., gt=0, description="Width in mm")
    thickness_mm: float = Field(..., gt=0, description="Thickness in mm")


class RoundBarParameters(BaseModel):
    diameter_mm: float = Field(..., gt=0, description="Diameter in mm")


class SquareBarParameters(BaseModel):
    width_mm: float = Field(..., gt=0, description="Width / side in mm")


class CustomParameters(BaseModel):
    polygon_vertices: List[Tuple[float, float]] = Field(
        ..., min_length=3, description="List of (x, y) 2D polygon vertices defining cross section"
    )


# Product base and mutation schemas
class ProductBase(BaseModel):
    sku: str = Field(..., min_length=2, max_length=100, description="Unique product SKU")
    name: str = Field(..., min_length=2, max_length=200, description="Descriptive product name")
    profile_type: str = Field(
        ...,
        pattern="^(SHS|RHS|WF|I_BEAM|ANGLE|CHANNEL|FLAT_BAR|ROUND_BAR|SQUARE_BAR|CUSTOM)$",
        description="Profile geometry category",
    )
    length_mm: int = Field(..., gt=0, description="Piece length in millimeters")
    weight_per_piece_kg: float = Field(..., gt=0, description="Authoritative weight per piece in kg")
    stock_qty: int = Field(0, ge=0, description="Available stock quantity in pieces (must not be negative)")
    material_grade: Optional[str] = Field(None, max_length=100, description="Material grade, e.g. SS400, BJTP 280")
    display_color: Optional[str] = Field("#3b82f6", max_length=30, description="Hex color for 3D visualization")
    is_active: bool = Field(True, description="Whether product is active")
    profile_parameters: Dict[str, Any] = Field(default_factory=dict, description="Geometric parameters for profile")


class ProductCreate(ProductBase):
    @model_validator(mode="after")
    def validate_profile_parameters(self) -> "ProductCreate":
        params = self.profile_parameters
        ptype = self.profile_type
        try:
            if ptype == "SHS":
                SHSParameters(**params)
            elif ptype == "RHS":
                RHSParameters(**params)
            elif ptype == "WF":
                WFParameters(**params)
            elif ptype == "I_BEAM":
                IBeamParameters(**params)
            elif ptype == "ANGLE":
                AngleParameters(**params)
            elif ptype == "CHANNEL":
                ChannelParameters(**params)
            elif ptype == "FLAT_BAR":
                FlatBarParameters(**params)
            elif ptype == "ROUND_BAR":
                RoundBarParameters(**params)
            elif ptype == "SQUARE_BAR":
                SquareBarParameters(**params)
            elif ptype == "CUSTOM":
                CustomParameters(**params)
        except Exception as exc:
            raise ValueError(f"Invalid profile parameters for {ptype}: {str(exc)}")
        return self


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    length_mm: Optional[int] = Field(None, gt=0)
    weight_per_piece_kg: Optional[float] = Field(None, gt=0)
    stock_qty: Optional[int] = Field(None, ge=0)
    material_grade: Optional[str] = None
    display_color: Optional[str] = None
    is_active: Optional[bool] = None
    profile_parameters: Optional[Dict[str, Any]] = None


class ProductResponse(ProductBase):
    id: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}

