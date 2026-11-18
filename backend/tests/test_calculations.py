import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.calculation_service import (
    calculate_session_metrics,
    validate_loading_session,
    compute_item_bounds,
    check_aabb_collision,
    BoundingBox3D,
)


def test_compute_item_bounds_and_aabb_collision():
    # Item 1: at (0, 0, 0), length 6000 along X, width 100, height 50
    item1 = {
        "position_x_mm": 0,
        "position_y_mm": 0,
        "position_z_mm": 0,
        "rotation_code": "R0",
        "product_snapshot": {
            "name": "Beam 1",
            "length_mm": 6000,
            "profile_type": "RHS",
            "profile_parameters": {"width_mm": 100, "height_mm": 50},
        },
    }
    bounds1 = compute_item_bounds(item1)
    assert bounds1.min_x == 0
    assert bounds1.max_x == 6000
    assert bounds1.min_y == 0
    assert bounds1.max_y == 100
    assert bounds1.min_z == 0
    assert bounds1.max_z == 50

    # Item 2: overlapping with item 1
    item2 = {
        "position_x_mm": 1000,
        "position_y_mm": 20,
        "position_z_mm": 10,
        "rotation_code": "R0",
        "product_snapshot": {
            "name": "Beam 2",
            "length_mm": 4000,
            "profile_type": "RHS",
            "profile_parameters": {"width_mm": 100, "height_mm": 50},
        },
    }
    bounds2 = compute_item_bounds(item2)
    assert check_aabb_collision(bounds1, bounds2) is True

    # Item 3: non-overlapping (placed beside item 1 in Y)
    item3 = {
        "position_x_mm": 0,
        "position_y_mm": 200,
        "position_z_mm": 0,
        "rotation_code": "R0",
        "product_snapshot": {
            "name": "Beam 3",
            "length_mm": 6000,
            "profile_type": "RHS",
            "profile_parameters": {"width_mm": 100, "height_mm": 50},
        },
    }
    bounds3 = compute_item_bounds(item3)
    assert check_aabb_collision(bounds1, bounds3) is False


def test_calculate_session_metrics_and_cog():
    truck = {
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 20000.0,
    }

    # Two identical 500 kg items:
    # Item A: center at X=2000, Y=1200, Z=50
    # Item B: center at X=6000, Y=1200, Z=50
    # Expected CoG X: (2000*500 + 6000*500) / 1000 = 4000 mm
    # Expected CoG Y: 1200 mm (dead center)
    items = [
        {
            "position_x_mm": 1000,  # length 2000 -> center X = 2000
            "position_y_mm": 1100,  # width 200 -> center Y = 1200
            "position_z_mm": 0,     # height 100 -> center Z = 50
            "rotation_code": "R0",
            "quantity": 1,
            "product_snapshot": {
                "sku": "SKU-A",
                "name": "Product A",
                "length_mm": 2000,
                "weight_per_piece_kg": 500.0,
                "profile_parameters": {"width_mm": 200, "height_mm": 100},
            },
        },
        {
            "position_x_mm": 5000,  # length 2000 -> center X = 6000
            "position_y_mm": 1100,  # width 200 -> center Y = 1200
            "position_z_mm": 0,     # height 100 -> center Z = 50
            "rotation_code": "R0",
            "quantity": 1,
            "product_snapshot": {
                "sku": "SKU-B",
                "name": "Product B",
                "length_mm": 2000,
                "weight_per_piece_kg": 500.0,
                "profile_parameters": {"width_mm": 200, "height_mm": 100},
            },
        },
    ]

    metrics = calculate_session_metrics(truck, items)
    assert metrics.total_pieces == 2
    assert metrics.total_cargo_mass_kg == 1000.0
    assert metrics.remaining_payload_kg == 19000.0
    assert metrics.payload_utilization_pct == 5.0  # 1000 / 20000 * 100
    assert metrics.center_of_gravity.x_mm == 4000.0
    assert metrics.center_of_gravity.y_mm == 1200.0
    assert metrics.center_of_gravity.z_mm == 50.0
    assert metrics.center_of_gravity.lateral_balance_pct == 50.0


def test_validate_loading_session_boundary_and_overload():
    truck = {
        "bed_length_mm": 10000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2000,
        "max_payload_kg": 1000.0,
    }

    # Out of bounds item (length 12,000 exceeds bed length 10,000)
    # and weight 1500 exceeds max payload 1000
    items = [
        {
            "position_x_mm": 0,
            "position_y_mm": 0,
            "position_z_mm": 0,
            "rotation_code": "R0",
            "quantity": 1,
            "product_snapshot": {
                "name": "Oversized Item",
                "length_mm": 12000,
                "weight_per_piece_kg": 1500.0,
                "profile_parameters": {"width_mm": 200, "height_mm": 200},
            },
        }
    ]

    report = validate_loading_session(truck, items)
    assert report.is_overall_valid is False
    check_names = {c.check_name: c for c in report.checks}
    assert check_names["Envelope Boundaries"].is_valid is False
    assert check_names["Payload Capacity"].is_valid is False
    # Axle check should be NOT_ASSESSED when axle ratings missing
    assert check_names["Axle Distribution"].status == "NOT_ASSESSED"
    # Transport Safety Certification should be NOT_ASSESSED
    assert check_names["Transport Safety Certification"].status == "NOT_ASSESSED"


def test_loading_session_api_crud_flow():
    with TestClient(app) as client:
        # 1. Fetch available truck
        t_res = client.get("/api/v1/trucks")
        assert t_res.status_code == 200
        trucks = t_res.json()
        assert len(trucks) > 0
        truck_id = trucks[0]["id"]

        # 2. Fetch available product
        p_res = client.get("/api/v1/products")
        assert p_res.status_code == 200
        products = p_res.json()
        assert len(products) > 0
        prod = products[0]

        # 3. Create draft loading session
        create_payload = {
            "truck_id": truck_id,
            "mode": "manual",
            "requested_objective": "balanced_axle",
            "items": [
                {
                    "product_id": prod["id"],
                    "product_snapshot": prod,
                    "quantity": 1,
                    "position_x_mm": 500,
                    "position_y_mm": 200,
                    "position_z_mm": 0,
                    "rotation_code": "R0",
                }
            ],
        }
        res = client.post("/api/v1/loading-sessions", json=create_payload)
        assert res.status_code == 201
        session = res.json()
        session_id = session["id"]
        assert session["session_number"].startswith("LS-")
        assert session["status"] == "draft"
        assert len(session["items"]) == 1
        assert session["metrics"]["total_cargo_mass_kg"] == prod["weight_per_piece_kg"]

        # 4. Get session by ID
        get_res = client.get(f"/api/v1/loading-sessions/{session_id}")
        assert get_res.status_code == 200
        get_data = get_res.json()
        assert get_data["id"] == session_id
        assert get_data["validation_report"]["is_overall_valid"] is True

        # 5. Add a second item
        add_payload = {
            "product_id": prod["id"],
            "product_snapshot": prod,
            "quantity": 1,
            "position_x_mm": 500,
            "position_y_mm": 500,
            "position_z_mm": 0,
            "rotation_code": "R0",
        }
        add_res = client.post(f"/api/v1/loading-sessions/{session_id}/items", json=add_payload)
        assert add_res.status_code == 201
        added_item = add_res.json()
        item_id = added_item["id"]

        # 6. Validate session
        val_res = client.post(f"/api/v1/loading-sessions/{session_id}/validate")
        assert val_res.status_code == 200
        val_data = val_res.json()
        assert val_data["metrics"]["total_pieces"] == 2

        # 7. Delete an item
        del_res = client.delete(f"/api/v1/loading-sessions/{session_id}/items/{item_id}")
        assert del_res.status_code == 204

        # 8. Complete session
        comp_res = client.post(f"/api/v1/loading-sessions/{session_id}/complete")
        assert comp_res.status_code == 200
        comp_data = comp_res.json()
        assert comp_data["status"] == "completed"
        assert comp_data["completed_at"] is not None
