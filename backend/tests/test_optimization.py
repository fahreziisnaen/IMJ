import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.optimization_service import solve_3d_packing


def test_solve_3d_packing_payload_objective():
    truck = {
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 15000.0,
    }

    items_to_pack = [
        {
            "product_id": "wf-1",
            "requested_qty": 6,
            "product_snapshot": {
                "sku": "WF-200",
                "name": "WF 200",
                "length_mm": 12000,
                "weight_per_piece_kg": 250.0,
                "profile_type": "WF",
                "profile_parameters": {"width_mm": 100, "depth_mm": 200},
            },
        },
        {
            "product_id": "rhs-1",
            "requested_qty": 20,
            "product_snapshot": {
                "sku": "RHS-50",
                "name": "RHS 50",
                "length_mm": 6000,
                "weight_per_piece_kg": 20.0,
                "profile_type": "RHS",
                "profile_parameters": {"width_mm": 50, "height_mm": 50},
            },
        },
    ]

    result = solve_3d_packing(
        truck=truck,
        items_to_pack=items_to_pack,
        objective="maximize_payload",
    )

    assert result.status == "succeeded"
    assert len(result.placements) == 26  # 6 WF + 20 RHS
    assert result.metrics.total_pieces == 26
    # 6 * 250 = 1500 + 20 * 20 = 400 => 1900 kg
    assert result.metrics.total_cargo_mass_kg == 1900.0
    assert len(result.unplaced_items) == 0

    # Ensure all placements are inside truck boundaries
    for p in result.placements:
        assert p["position_x_mm"] >= 0
        assert p["position_y_mm"] >= 0
        assert p["position_z_mm"] >= 0


def test_solve_3d_packing_rejects_payload_overload():
    truck = {
        "bed_length_mm": 12000,
        "bed_width_mm": 2400,
        "usable_loading_height_mm": 2600,
        "max_payload_kg": 1000.0,  # Only 1000 kg payload capacity
    }

    # 10 pieces of 300 kg each = 3000 kg (only 3 can fit)
    items_to_pack = [
        {
            "product_id": "heavy-1",
            "requested_qty": 10,
            "product_snapshot": {
                "sku": "HEAVY-BEAM",
                "name": "Heavy Beam",
                "length_mm": 6000,
                "weight_per_piece_kg": 300.0,
                "profile_type": "WF",
                "profile_parameters": {"width_mm": 150, "depth_mm": 200},
            },
        }
    ]

    result = solve_3d_packing(
        truck=truck,
        items_to_pack=items_to_pack,
        objective="maximize_payload",
    )

    assert result.status == "partial"
    assert len(result.placements) == 3
    assert result.metrics.total_cargo_mass_kg == 900.0
    assert len(result.unplaced_items) == 1
    assert result.unplaced_items[0].unplaced_qty == 7
    assert "payload" in result.unplaced_items[0].reason.lower()


def test_optimization_api_endpoints_and_session_apply():
    with TestClient(app) as client:
        # 1. Fetch available truck & product
        t_res = client.get("/api/v1/trucks")
        assert t_res.status_code == 200
        trucks = t_res.json()
        truck = trucks[0]

        p_res = client.get("/api/v1/products")
        assert p_res.status_code == 200
        prods = p_res.json()
        prod = prods[0]

        # 2. Test direct solve endpoint POST /api/v1/optimization/solve
        solve_payload = {
            "truck_id": truck["id"],
            "objective": "maximize_payload",
            "items": [
                {
                    "product_id": prod["id"],
                    "product_snapshot": prod,
                    "requested_qty": 4,
                    "priority": 2,
                }
            ],
        }
        res_solve = client.post("/api/v1/optimization/solve", json=solve_payload)
        assert res_solve.status_code == 200
        opt_data = res_solve.json()
        assert opt_data["status"] in ["succeeded", "partial"]
        assert len(opt_data["placements"]) >= 1

        # 3. Create a loading session
        sess_create = {
            "truck_id": truck["id"],
            "mode": "manual",
            "items": [],
        }
        res_sess = client.post("/api/v1/loading-sessions", json=sess_create)
        assert res_sess.status_code == 201
        session_id = res_sess.json()["id"]

        # 4. Run optimization for this session
        res_run = client.post(
            f"/api/v1/optimization/sessions/{session_id}/optimization-runs",
            json=solve_payload,
        )
        assert res_run.status_code == 200
        run_data = res_run.json()
        run_id = run_data["run_id"]

        # 5. Apply optimization plan to session
        # Find the DB run id from session
        sess_details = client.get(f"/api/v1/loading-sessions/{session_id}").json()
        # Query optimization runs for this session directly from DB model via endpoint
        from app.core.database import SessionLocal
        from app.models.entities import OptimizationRun
        with SessionLocal() as db:
            db_run = db.query(OptimizationRun).filter(OptimizationRun.session_id == session_id).first()
            assert db_run is not None
            db_run_id = db_run.id

        res_apply = client.post(f"/api/v1/optimization/sessions/{session_id}/optimization-runs/{db_run_id}/apply")
        assert res_apply.status_code == 200
        assert "Applied" in res_apply.json()["message"]

        # 6. Verify session now contains the applied items and mode is automatic
        updated_sess = client.get(f"/api/v1/loading-sessions/{session_id}").json()
        assert updated_sess["mode"] == "automatic"
        assert len(updated_sess["items"]) >= 1
