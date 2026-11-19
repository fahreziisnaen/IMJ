import time
import uuid
from typing import List, Dict, Any, Optional, Tuple
from pydantic import BaseModel, Field

from app.services.calculation_service import (
    compute_item_bounds,
    check_aabb_collision,
    calculate_session_metrics,
    BoundingBox3D,
    SessionMetrics,
)


class PlacementCandidate(BaseModel):
    product_id: Optional[str] = None
    product_snapshot: Dict[str, Any]
    quantity: int = 1
    position_x_mm: int
    position_y_mm: int
    position_z_mm: int
    rotation_code: str = "R0"
    layer_index: int = 0
    placement_group: Optional[str] = None


class UnplacedItemRecord(BaseModel):
    product_id: Optional[str] = None
    sku: str
    name: str
    requested_qty: int
    placed_qty: int
    unplaced_qty: int
    reason: str


class OptimizationResult(BaseModel):
    run_id: str
    algorithm_name: str
    algorithm_version: str
    status: str  # succeeded, partial, infeasible, failed
    objective: str
    placements: List[Dict[str, Any]]
    unplaced_items: List[UnplacedItemRecord]
    metrics: SessionMetrics
    warnings: List[str]
    runtime_ms: float
    message: str


def get_oriented_dimensions(product: Dict[str, Any], rotation_code: str) -> Tuple[float, float, float]:
    params = product.get("profile_parameters", {})
    length = float(product.get("length_mm", 6000))
    ptype = product.get("profile_type", "RHS")

    width = float(params.get("width_mm", params.get("flange_width_mm", params.get("leg_a_mm", 50))))
    height = float(params.get("height_mm", params.get("depth_mm", params.get("leg_b_mm", params.get("diameter_mm", 50)))))

    is_lengthwise = rotation_code in ["R0", "R180"]
    dim_x = length if is_lengthwise else width
    dim_y = width if is_lengthwise else length
    dim_z = height

    return dim_x, dim_y, dim_z


def solve_3d_packing(
    truck: Dict[str, Any],
    items_to_pack: List[Dict[str, Any]],
    objective: str = "maximize_payload",
    allowed_rotations: Optional[List[str]] = None,
    time_limit_ms: float = 3000.0,
    stacking_strategy: str = "vertical_bundle",
    max_bundle_width_mm: float = 600.0,
) -> OptimizationResult:
    """
    Industrial 3D Packing Heuristic Engine for Long Steel Products.
    Adheres to physical envelope constraints, payload capacity, orientation rules,
    and stacking layer support.
    """
    start_time = time.time()
    run_id = f"opt-{uuid.uuid4().hex[:8]}"

    if allowed_rotations is None:
        allowed_rotations = ["R0"]  # By default lengthwise for long steel

    bed_length = float(truck.get("bed_length_mm", 12000))
    bed_width = float(truck.get("bed_width_mm", 2400))
    bed_height = float(truck.get("usable_loading_height_mm", 2600))
    max_payload = float(truck.get("max_payload_kg", 13000.0))

    # 1. Expand requested items into discrete pieces
    discrete_pieces = []
    sku_requested_map: Dict[str, Dict[str, Any]] = {}

    for req in items_to_pack:
        prod = req.get("product_snapshot", {})
        sku = prod.get("sku", "UNKNOWN")
        name = prod.get("name", sku)
        qty = int(req.get("requested_qty", req.get("quantity", 1)))
        weight = float(prod.get("weight_per_piece_kg", 0.0))
        length = float(prod.get("length_mm", 6000))
        priority = int(req.get("priority", 1))

        if sku not in sku_requested_map:
            sku_requested_map[sku] = {
                "product_id": req.get("product_id"),
                "sku": sku,
                "name": name,
                "requested_qty": 0,
                "placed_qty": 0,
                "product_snapshot": prod,
            }
        sku_requested_map[sku]["requested_qty"] += qty

        for _ in range(qty):
            discrete_pieces.append({
                "product_id": req.get("product_id"),
                "sku": sku,
                "product_snapshot": prod,
                "weight": weight,
                "length": length,
                "priority": priority,
            })

    # 2. Sort pieces using objective-guided heuristics
    if objective == "maximize_payload":
        # Heaviest first, then longest
        discrete_pieces.sort(key=lambda p: (p["weight"], p["length"]), reverse=True)
    elif objective == "maximize_pieces":
        # Lightest and shortest first to maximize count
        discrete_pieces.sort(key=lambda p: (p["weight"], p["length"]))
    elif objective == "priority_weighted":
        discrete_pieces.sort(key=lambda p: (p["priority"], p["weight"]), reverse=True)
    else:
        # Default: longest first (structural foundation on bottom)
        discrete_pieces.sort(key=lambda p: (p["length"], p["weight"]), reverse=True)

    # 3. Layer and Shelf Packing Heuristic
    placed_items: List[Dict[str, Any]] = []
    placed_bounds: List[BoundingBox3D] = []
    current_cargo_mass = 0.0
    warnings: List[str] = []

    # Extreme point anchor candidate coordinates
    anchor_points: List[Tuple[float, float, float]] = [(0.0, 0.0, 0.0)]

    for piece in discrete_pieces:
        # Check elapsed time budget
        if (time.time() - start_time) * 1000 > time_limit_ms:
            warnings.append("Optimization search budget reached; returning best feasible partial layout found.")
            break

        piece_weight = piece["weight"]
        if current_cargo_mass + piece_weight > max_payload:
            continue

        prod = piece["product_snapshot"]
        placed = False

        # Try candidate rotations
        for rot in allowed_rotations:
            dim_x, dim_y, dim_z = get_oriented_dimensions(prod, rot)

            # Sort anchor points according to chosen stacking strategy
            if stacking_strategy == "vertical_bundle":
                bundle_w = max(100.0, min(max_bundle_width_mm, bed_width))
                # Sort: Bay (X) -> Tier (Z // 1200) -> Bundle Lane (Y // bundle_w) -> Height (Z) -> Width (Y) -> Length (X)
                anchor_points.sort(key=lambda pt: (
                    int(pt[0] // max(1000.0, dim_x)),
                    int(pt[2] // 1200.0),
                    int(pt[1] // bundle_w),
                    pt[2],
                    pt[1],
                    pt[0],
                ))
            else:
                # Floor spread first: bottom-first (Z), front-first (X), left-first (Y)
                anchor_points.sort(key=lambda pt: (pt[2], pt[0], pt[1]))

            for pt_x, pt_y, pt_z in anchor_points:
                # Boundary check
                if pt_x + dim_x > bed_length or pt_y + dim_y > bed_width or pt_z + dim_z > bed_height:
                    continue

                candidate_box = BoundingBox3D(
                    min_x=pt_x,
                    max_x=pt_x + dim_x,
                    min_y=pt_y,
                    max_y=pt_y + dim_y,
                    min_z=pt_z,
                    max_z=pt_z + dim_z,
                )

                # Collision check against all already placed items
                collision = False
                for b in placed_bounds:
                    if check_aabb_collision(candidate_box, b, tolerance_mm=0.5):
                        collision = True
                        break

                if collision:
                    continue

                # Stacking / Support Check: if not on floor (Z > 2), must have support beneath
                if pt_z > 2.0:
                    has_support = False
                    for b in placed_bounds:
                        if abs(b.max_z - pt_z) <= 5.0:
                            # Horizontal overlap
                            if (
                                candidate_box.min_x < b.max_x
                                and candidate_box.max_x > b.min_x
                                and candidate_box.min_y < b.max_y
                                and candidate_box.max_y > b.min_y
                            ):
                                has_support = True
                                break
                    if not has_support:
                        continue

                # Feasible position found!
                placed_item = {
                    "product_id": piece["product_id"],
                    "product_snapshot": prod,
                    "quantity": 1,
                    "position_x_mm": int(round(pt_x)),
                    "position_y_mm": int(round(pt_y)),
                    "position_z_mm": int(round(pt_z)),
                    "rotation_code": rot,
                    "layer_index": int(round(pt_z / max(10.0, dim_z))),
                    "validation": {"is_valid": True, "collision": False, "out_of_bounds": False},
                }

                placed_items.append(placed_item)
                placed_bounds.append(candidate_box)
                current_cargo_mass += piece_weight
                sku_requested_map[piece["sku"]]["placed_qty"] += 1

                # Clean up the used anchor point
                if (pt_x, pt_y, pt_z) in anchor_points:
                    anchor_points.remove((pt_x, pt_y, pt_z))

                # Generate new anchor points adjacent to this placed item
                new_anchors = [
                    (pt_x + dim_x, pt_y, pt_z),       # Behind
                    (pt_x, pt_y + dim_y, pt_z),       # Beside (to right)
                    (pt_x, pt_y, pt_z + dim_z),       # On top
                ]
                for na in new_anchors:
                    if na[0] < bed_length and na[1] < bed_width and na[2] < bed_height:
                        if na not in anchor_points:
                            anchor_points.append(na)

                placed = True
                break

            if placed:
                break

    elapsed_ms = round((time.time() - start_time) * 1000, 2)

    # 4. Compile unplaced items list
    unplaced_records: List[UnplacedItemRecord] = []
    for data in sku_requested_map.values():
        unplaced = data["requested_qty"] - data["placed_qty"]
        if unplaced > 0:
            piece_w = float(data["product_snapshot"].get("weight_per_piece_kg", 0.0))
            if current_cargo_mass + piece_w > max_payload:
                reason = "Exceeds truck payload capacity"
            else:
                reason = "Exceeds usable envelope dimensions or stacking boundary"

            unplaced_records.append(UnplacedItemRecord(
                product_id=data["product_id"],
                sku=data["sku"],
                name=data["name"],
                requested_qty=data["requested_qty"],
                placed_qty=data["placed_qty"],
                unplaced_qty=unplaced,
                reason=reason,
            ))

    # 5. Compute metrics
    metrics = calculate_session_metrics(truck, placed_items)

    total_requested = sum(d["requested_qty"] for d in sku_requested_map.values())
    total_placed = len(placed_items)

    if total_placed == total_requested and total_placed > 0:
        status = "succeeded"
        msg = f"Feasible layout found: All {total_placed} requested pieces arranged successfully."
    elif total_placed > 0:
        status = "partial"
        msg = f"Best feasible layout found within search budget: {total_placed} of {total_requested} pieces placed ({metrics.total_cargo_mass_kg} kg loaded)."
    else:
        status = "infeasible"
        msg = "No feasible layout found under current constraints (pieces exceed truck envelope or payload)."

    return OptimizationResult(
        run_id=run_id,
        algorithm_name="IMJ Long Steel Layer-ExtremePoint Heuristic",
        algorithm_version="1.0.0",
        status=status,
        objective=objective,
        placements=placed_items,
        unplaced_items=unplaced_records,
        metrics=metrics,
        warnings=warnings,
        runtime_ms=elapsed_ms,
        message=msg,
    )
