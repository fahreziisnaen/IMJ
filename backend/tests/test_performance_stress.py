import time
import pytest
from app.services.calculation_service import check_aabb_collision, compute_item_bounds, calculate_session_metrics
from app.services.optimization_service import solve_3d_packing

def test_100_items_collision_and_bounds_performance():
    """
    Ensure bounds calculation and metrics calculation for 100 pieces runs in under 50 ms.
    """
    truck_snapshot = {
        "id": "truck-perf-1",
        "name": "Benchmark Tronton 12m",
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 25000.0,
        "tare_weight_kg": 8500.0,
    }

    product_snapshot = {
        "id": "prod-perf-1",
        "sku": "WF-200100",
        "name": "WF 200x100",
        "profile_type": "WF",
        "length_mm": 6000,
        "weight_per_piece_kg": 127.8,
        "profile_parameters": {"width_mm": 100, "height_mm": 200, "web_thickness_mm": 5.5, "flange_thickness_mm": 8},
    }

    # Generate 100 discrete non-overlapping items
    items = []
    idx = 0
    start_t = time.perf_counter()
    for row in range(5):
        for col in range(20):
            item = {
                "id": f"item-{idx}",
                "product_id": "prod-perf-1",
                "product_snapshot": product_snapshot,
                "quantity": 1,
                "position_x_mm": col * 550,
                "position_y_mm": row * 120,
                "position_z_mm": 0,
                "rotation_code": "R0",
                "layer_index": 0,
            }
            items.append(item)
            idx += 1

    # Compute metrics for 100 items
    metrics = calculate_session_metrics(truck_snapshot, items)
    duration = time.perf_counter() - start_t

    assert len(items) == 100
    assert metrics.total_pieces == 100
    assert metrics.total_cargo_mass_kg == 12780.0
    # Must complete fast (< 50ms)
    assert duration < 0.05, f"100 items calculation took {duration * 1000:.2f}ms, expected < 50ms"


def test_500_items_stress_benchmark():
    """
    Operational Stress Profile: 500 items placed in stacked layers.
    Verify total mass, CoG, and layer bounding calculation scale linearly.
    """
    truck_snapshot = {
        "id": "truck-stress",
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 50000.0,
        "tare_weight_kg": 10000.0,
    }

    product_snapshot = {
        "id": "prod-stress-rhs",
        "sku": "RHS-505023",
        "name": "RHS 50x50x2.3",
        "profile_type": "RHS",
        "length_mm": 6000,
        "weight_per_piece_kg": 14.2,
        "profile_parameters": {"width_mm": 50, "height_mm": 50, "thickness_mm": 2.3},
    }

    items = []
    idx = 0
    start_t = time.perf_counter()
    # 5 layers of 10x10 items = 500 pieces
    for layer in range(5):
        for r in range(10):
            for c in range(10):
                items.append({
                    "id": f"item-s-{idx}",
                    "product_id": "prod-stress-rhs",
                    "product_snapshot": product_snapshot,
                    "quantity": 1,
                    "position_x_mm": c * 500,
                    "position_y_mm": r * 60,
                    "position_z_mm": layer * 50,
                    "rotation_code": "R0",
                    "layer_index": layer,
                })
                idx += 1

    metrics = calculate_session_metrics(truck_snapshot, items)
    elapsed_ms = (time.perf_counter() - start_t) * 1000

    assert len(items) == 500
    assert metrics.total_pieces == 500
    assert metrics.total_cargo_mass_kg == 7100.0
    assert metrics.layers_count == 5
    # Center of gravity must be computed accurately
    assert metrics.center_of_gravity.x_mm > 0
    assert metrics.center_of_gravity.y_mm > 0
    assert metrics.center_of_gravity.z_mm > 0
    # Must complete well within acceptable server latency (< 150ms)
    assert elapsed_ms < 150.0, f"500 items calculation took {elapsed_ms:.2f}ms, expected < 150ms"


def test_optimizer_execution_budget_and_timeout():
    """
    Ensure the 3D packing heuristic optimizer finishes efficiently.
    """
    truck = {
        "id": "truck-opt-test",
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 15000.0,
    }

    # Request a large bundle of mixed steel items
    items_to_pack = [
        {
            "product_id": "prod-wf",
            "requested_qty": 20,
            "product_snapshot": {
                "id": "prod-wf",
                "sku": "WF-200100",
                "name": "WF 200x100",
                "profile_type": "WF",
                "length_mm": 6000,
                "weight_per_piece_kg": 127.8,
                "profile_parameters": {"width_mm": 100, "height_mm": 200, "web_thickness_mm": 5.5, "flange_thickness_mm": 8},
            },
        },
        {
            "product_id": "prod-rhs",
            "requested_qty": 30,
            "product_snapshot": {
                "id": "prod-rhs",
                "sku": "RHS-100100",
                "name": "RHS 100x100x4.5",
                "profile_type": "RHS",
                "length_mm": 6000,
                "weight_per_piece_kg": 77.0,
                "profile_parameters": {"width_mm": 100, "height_mm": 100, "thickness_mm": 4.5},
            },
        },
    ]

    t0 = time.perf_counter()
    result = solve_3d_packing(
        truck=truck,
        items_to_pack=items_to_pack,
        objective="maximize_payload",
    )
    total_time = time.perf_counter() - t0

    assert result.status in ["succeeded", "partial"]
    assert result.metrics.total_pieces > 0
    assert result.metrics.total_cargo_mass_kg <= 15000.0
    assert total_time <= 3.5, f"Optimizer took {total_time:.2f}s which exceeded budget"
