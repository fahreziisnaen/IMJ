import math
from typing import List, Dict, Any, Tuple, Optional
from pydantic import BaseModel, Field


class BoundingBox3D(BaseModel):
    min_x: float
    max_x: float
    min_y: float
    max_y: float
    min_z: float
    max_z: float


class ValidationCheckResult(BaseModel):
    check_name: str
    status: str  # VALID, INVALID, WARNING, NOT_ASSESSED
    is_valid: bool
    details: str
    metrics: Dict[str, Any] = Field(default_factory=dict)


class CenterOfGravity(BaseModel):
    x_mm: float
    y_mm: float
    z_mm: float
    longitudinal_balance_pct: float  # Percentage from front to rear
    lateral_balance_pct: float       # Percentage from left to right


class SessionMetrics(BaseModel):
    total_pieces: int
    product_types_count: int
    total_cargo_mass_kg: float
    max_payload_kg: float
    remaining_payload_kg: float
    payload_utilization_pct: float
    occupied_volume_m3: float
    truck_envelope_volume_m3: float
    volume_utilization_pct: float
    layers_count: int
    center_of_gravity: CenterOfGravity
    product_breakdown: List[Dict[str, Any]]


class FullValidationReport(BaseModel):
    is_overall_valid: bool
    metrics: SessionMetrics
    checks: List[ValidationCheckResult]
    warnings: List[str]


def compute_item_bounds(item: Dict[str, Any]) -> BoundingBox3D:
    pos_x = float(item["position_x_mm"])
    pos_y = float(item["position_y_mm"])
    pos_z = float(item["position_z_mm"])
    rot = item.get("rotation_code", "R0")

    product = item.get("product_snapshot", {})
    params = product.get("profile_parameters", {})
    length_mm = float(product.get("length_mm", 6000))
    ptype = product.get("profile_type", "RHS")

    # Dimensions in cross-section
    width_mm = float(params.get("width_mm", params.get("flange_width_mm", 50)))
    height_mm = float(params.get("height_mm", params.get("depth_mm", params.get("diameter_mm", 50))))

    is_length_along_x = rot in ["R0", "R180"]
    dim_x = length_mm if is_length_along_x else width_mm
    dim_y = width_mm if is_length_along_x else length_mm
    dim_z = height_mm

    return BoundingBox3D(
        min_x=pos_x,
        max_x=pos_x + dim_x,
        min_y=pos_y,
        max_y=pos_y + dim_y,
        min_z=pos_z,
        max_z=pos_z + dim_z,
    )


def check_aabb_collision(b1: BoundingBox3D, b2: BoundingBox3D, tolerance_mm: float = 0.5) -> bool:
    return (
        b1.min_x < b2.max_x - tolerance_mm
        and b1.max_x > b2.min_x + tolerance_mm
        and b1.min_y < b2.max_y - tolerance_mm
        and b1.max_y > b2.min_y + tolerance_mm
        and b1.min_z < b2.max_z - tolerance_mm
        and b1.max_z > b2.min_z + tolerance_mm
    )


def calculate_session_metrics(truck: Dict[str, Any], items: List[Dict[str, Any]]) -> SessionMetrics:
    total_pieces = len(items)
    max_payload_kg = float(truck.get("max_payload_kg", 13000.0))
    bed_length_mm = float(truck.get("bed_length_mm", 12000))
    bed_width_mm = float(truck.get("bed_width_mm", 2400))
    bed_height_mm = float(truck.get("usable_loading_height_mm", 2600))

    envelope_volume_m3 = (bed_length_mm * bed_width_mm * bed_height_mm) / 1e9

    total_cargo_mass_kg = 0.0
    occupied_volume_m3 = 0.0

    weighted_x = 0.0
    weighted_y = 0.0
    weighted_z = 0.0

    sku_counts: Dict[str, Dict[str, Any]] = {}
    z_positions = set()

    for item in items:
        p = item.get("product_snapshot", {})
        sku = p.get("sku", "UNKNOWN")
        mass_pc = float(p.get("weight_per_piece_kg", 0.0))
        qty = int(item.get("quantity", 1))

        item_mass = mass_pc * qty
        total_cargo_mass_kg += item_mass

        # Bounds & center of this piece
        bounds = compute_item_bounds(item)
        center_x = (bounds.min_x + bounds.max_x) / 2.0
        center_y = (bounds.min_y + bounds.max_y) / 2.0
        center_z = (bounds.min_z + bounds.max_z) / 2.0

        weighted_x += item_mass * center_x
        weighted_y += item_mass * center_y
        weighted_z += item_mass * center_z

        vol = ((bounds.max_x - bounds.min_x) * (bounds.max_y - bounds.min_y) * (bounds.max_z - bounds.min_z)) / 1e9
        occupied_volume_m3 += vol * qty

        z_positions.add(round(bounds.min_z, 1))

        if sku not in sku_counts:
            sku_counts[sku] = {
                "sku": sku,
                "name": p.get("name", sku),
                "count": 0,
                "mass_kg": 0.0,
                "color": p.get("display_color", "#3b82f6"),
            }
        sku_counts[sku]["count"] += qty
        sku_counts[sku]["mass_kg"] += item_mass

    # Calculate Center of Gravity (CoG)
    if total_cargo_mass_kg > 0:
        cog_x = weighted_x / total_cargo_mass_kg
        cog_y = weighted_y / total_cargo_mass_kg
        cog_z = weighted_z / total_cargo_mass_kg
    else:
        cog_x = bed_length_mm / 2.0
        cog_y = bed_width_mm / 2.0
        cog_z = 0.0

    longitudinal_balance_pct = round((cog_x / bed_length_mm) * 100, 1) if bed_length_mm > 0 else 50.0
    lateral_balance_pct = round((cog_y / bed_width_mm) * 100, 1) if bed_width_mm > 0 else 50.0

    cog = CenterOfGravity(
        x_mm=round(cog_x, 1),
        y_mm=round(cog_y, 1),
        z_mm=round(cog_z, 1),
        longitudinal_balance_pct=longitudinal_balance_pct,
        lateral_balance_pct=lateral_balance_pct,
    )

    remaining_payload_kg = max(0.0, max_payload_kg - total_cargo_mass_kg)
    payload_utilization_pct = min(100.0, (total_cargo_mass_kg / max_payload_kg) * 100.0) if max_payload_kg > 0 else 0.0
    volume_utilization_pct = min(100.0, (occupied_volume_m3 / envelope_volume_m3) * 100.0) if envelope_volume_m3 > 0 else 0.0

    # Build product breakdown list
    breakdown = []
    for data in sku_counts.values():
        pct = (data["count"] / total_pieces * 100.0) if total_pieces > 0 else 0.0
        breakdown.append({
            "sku": data["sku"],
            "name": data["name"],
            "count": data["count"],
            "mass_kg": round(data["mass_kg"], 1),
            "percentage": round(pct, 1),
            "color": data["color"],
        })
    breakdown.sort(key=lambda x: x["count"], reverse=True)

    return SessionMetrics(
        total_pieces=total_pieces,
        product_types_count=len(sku_counts),
        total_cargo_mass_kg=round(total_cargo_mass_kg, 1),
        max_payload_kg=max_payload_kg,
        remaining_payload_kg=round(remaining_payload_kg, 1),
        payload_utilization_pct=round(payload_utilization_pct, 1),
        occupied_volume_m3=round(occupied_volume_m3, 2),
        truck_envelope_volume_m3=round(envelope_volume_m3, 2),
        volume_utilization_pct=round(volume_utilization_pct, 1),
        layers_count=max(1, len(z_positions)) if items else 0,
        center_of_gravity=cog,
        product_breakdown=breakdown,
    )


def validate_loading_session(truck: Dict[str, Any], items: List[Dict[str, Any]]) -> FullValidationReport:
    metrics = calculate_session_metrics(truck, items)
    checks: List[ValidationCheckResult] = []
    warnings: List[str] = []

    bed_length_mm = float(truck.get("bed_length_mm", 12000))
    bed_width_mm = float(truck.get("bed_width_mm", 2400))
    bed_height_mm = float(truck.get("usable_loading_height_mm", 2600))
    max_payload_kg = float(truck.get("max_payload_kg", 13000))

    # Check 1: Loading Envelope Boundaries
    out_of_bounds_items = []
    item_bounds_list: List[Tuple[Dict[str, Any], BoundingBox3D]] = []

    for item in items:
        bounds = compute_item_bounds(item)
        item_bounds_list.append((item, bounds))

        if (
            bounds.min_x < 0
            or bounds.max_x > bed_length_mm
            or bounds.min_y < 0
            or bounds.max_y > bed_width_mm
            or bounds.min_z < 0
            or bounds.max_z > bed_height_mm
        ):
            out_of_bounds_items.append(item.get("product_snapshot", {}).get("name", "Item"))

    if out_of_bounds_items:
        checks.append(ValidationCheckResult(
            check_name="Envelope Boundaries",
            status="INVALID",
            is_valid=False,
            details=f"{len(out_of_bounds_items)} item(s) exceed truck loading boundaries: {', '.join(out_of_bounds_items[:3])}",
            metrics={"out_of_bounds_count": len(out_of_bounds_items)},
        ))
    else:
        checks.append(ValidationCheckResult(
            check_name="Envelope Boundaries",
            status="VALID",
            is_valid=True,
            details="All pieces are completely within usable bed length, width, and height envelope.",
            metrics={"bed_dimensions": f"{bed_length_mm} x {bed_width_mm} x {bed_height_mm} mm"},
        ))

    # Check 2: 3D Collisions between items
    collision_pairs = []
    n = len(item_bounds_list)
    for i in range(n):
        for j in range(i + 1, n):
            if check_aabb_collision(item_bounds_list[i][1], item_bounds_list[j][1]):
                name_a = item_bounds_list[i][0].get("product_snapshot", {}).get("name", f"Item {i}")
                name_b = item_bounds_list[j][0].get("product_snapshot", {}).get("name", f"Item {j}")
                collision_pairs.append((name_a, name_b))

    if collision_pairs:
        checks.append(ValidationCheckResult(
            check_name="Collision Overlap",
            status="INVALID",
            is_valid=False,
            details=f"Detected {len(collision_pairs)} overlapping collision(s).",
            metrics={"collision_count": len(collision_pairs)},
        ))
    else:
        checks.append(ValidationCheckResult(
            check_name="Collision Overlap",
            status="VALID",
            is_valid=True,
            details="No overlapping geometric collisions detected.",
            metrics={"collision_count": 0},
        ))

    # Check 3: Payload Capacity Limit
    if metrics.total_cargo_mass_kg > max_payload_kg:
        checks.append(ValidationCheckResult(
            check_name="Payload Capacity",
            status="INVALID",
            is_valid=False,
            details=f"Cargo weight ({metrics.total_cargo_mass_kg} kg) exceeds maximum payload ({max_payload_kg} kg).",
            metrics={"overload_kg": round(metrics.total_cargo_mass_kg - max_payload_kg, 1)},
        ))
    else:
        checks.append(ValidationCheckResult(
            check_name="Payload Capacity",
            status="VALID",
            is_valid=True,
            details=f"Cargo weight ({metrics.total_cargo_mass_kg} kg) within safe limit ({max_payload_kg} kg).",
            metrics={"remaining_payload_kg": metrics.remaining_payload_kg},
        ))

    # Check 4: Stacking & Support Assessment
    unsupported_items = []
    for item, bounds in item_bounds_list:
        if bounds.min_z <= 2.0:
            # Bottom layer on bed floor: fully supported
            continue

        # Check if supported by any lower item
        has_support = False
        for other, other_bounds in item_bounds_list:
            if other == item:
                continue
            # Check if other item is directly below (contact in Z)
            if abs(other_bounds.max_z - bounds.min_z) <= 5.0:
                # Check horizontal overlap
                if (
                    bounds.min_x < other_bounds.max_x
                    and bounds.max_x > other_bounds.min_x
                    and bounds.min_y < other_bounds.max_y
                    and bounds.max_y > other_bounds.min_y
                ):
                    has_support = True
                    break

        if not has_support:
            unsupported_items.append(item.get("product_snapshot", {}).get("name", "Upper item"))

    if unsupported_items:
        checks.append(ValidationCheckResult(
            check_name="Support & Stacking",
            status="WARNING",
            is_valid=True,
            details=f"{len(unsupported_items)} upper piece(s) lack detected lower support or bridging dunnage.",
            metrics={"unsupported_count": len(unsupported_items)},
        ))
        warnings.append("Some upper steel pieces require support dunnage or strapping verification.")
    else:
        checks.append(ValidationCheckResult(
            check_name="Support & Stacking",
            status="VALID",
            is_valid=True,
            details="All pieces have verified contact support on bed or underlying layers.",
            metrics={"unsupported_count": 0},
        ))

    # Check 5: Axle Load Distribution Assessment
    wheelbase_mm = truck.get("wheelbase_mm")
    max_front_axle = truck.get("max_front_axle_load_kg")
    max_rear_axle = truck.get("max_rear_axle_load_kg")

    if wheelbase_mm and (max_front_axle or max_rear_axle):
        # Calculate static axle load approximation
        tare_kg = float(truck.get("tare_weight_kg", 8000))
        dist_from_front = metrics.center_of_gravity.x_mm
        rear_ratio = min(1.0, max(0.0, dist_from_front / wheelbase_mm))
        front_ratio = 1.0 - rear_ratio

        cargo_front = metrics.total_cargo_mass_kg * front_ratio
        cargo_rear = metrics.total_cargo_mass_kg * rear_ratio

        est_front_total = (tare_kg * 0.4) + cargo_front
        est_rear_total = (tare_kg * 0.6) + cargo_rear

        is_axle_ok = True
        axle_details = f"Est Front: {round(est_front_total)} kg, Est Rear: {round(est_rear_total)} kg"

        if max_front_axle and est_front_total > max_front_axle:
            is_axle_ok = False
            axle_details += f" (Front exceeds {max_front_axle} kg rating)"
        if max_rear_axle and est_rear_total > max_rear_axle:
            is_axle_ok = False
            axle_details += f" (Rear exceeds {max_rear_axle} kg rating)"

        checks.append(ValidationCheckResult(
            check_name="Axle Distribution",
            status="VALID" if is_axle_ok else "WARNING",
            is_valid=is_axle_ok,
            details=axle_details,
            metrics={"estimated_front_kg": round(est_front_total), "estimated_rear_kg": round(est_rear_total)},
        ))
    else:
        checks.append(ValidationCheckResult(
            check_name="Axle Distribution",
            status="NOT_ASSESSED",
            is_valid=True,
            details="Axle geometry or tare distribution ratings not fully configured.",
            metrics={},
        ))

    # Check 6: Transport Safety Certification
    checks.append(ValidationCheckResult(
        check_name="Transport Safety Certification",
        status="NOT_ASSESSED",
        is_valid=True,
        details="Requires physical tie-down tensioning and certified loadmaster inspection.",
        metrics={},
    ))

    is_overall_valid = all(c.is_valid for c in checks if c.status in ["VALID", "INVALID"])

    return FullValidationReport(
        is_overall_valid=is_overall_valid,
        metrics=metrics,
        checks=checks,
        warnings=warnings,
    )
