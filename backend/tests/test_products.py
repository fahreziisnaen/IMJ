import pytest
from fastapi.testclient import TestClient
from app.main import app


def test_list_and_seed_products():
    with TestClient(app) as client:
        response = client.get("/api/v1/products")
        assert response.status_code == 200
        products = response.json()
        assert len(products) >= 6
        skus = [p["sku"] for p in products]
        assert "RHS-505023" in skus
        assert "WF-1507557" in skus


def test_create_and_get_product():
    with TestClient(app) as client:
        payload = {
            "sku": "WF-200100558",
            "name": "WF 200x100x5.5x8",
            "profile_type": "WF",
            "length_mm": 12000,
            "weight_per_piece_kg": 255.6,
            "stock_qty": 45,
            "material_grade": "SS400",
            "display_color": "#2563eb",
            "profile_parameters": {
                "depth_mm": 200,
                "width_mm": 100,
                "web_thickness_mm": 5.5,
                "flange_thickness_mm": 8.0,
            },
        }
        res = client.post("/api/v1/products", json=payload)
        assert res.status_code == 201
        created = res.json()
        assert created["sku"] == "WF-200100558"
        assert created["weight_per_piece_kg"] == 255.6
        assert created["profile_parameters"]["depth_mm"] == 200

        # Retrieve by ID
        get_res = client.get(f"/api/v1/products/{created['id']}")
        assert get_res.status_code == 200
        assert get_res.json()["name"] == "WF 200x100x5.5x8"


def test_reject_duplicate_sku():
    with TestClient(app) as client:
        payload = {
            "sku": "RHS-505023",  # Already seeded
            "name": "Duplicate RHS",
            "profile_type": "RHS",
            "length_mm": 6000,
            "weight_per_piece_kg": 14.2,
            "stock_qty": 10,
            "profile_parameters": {"width_mm": 50, "height_mm": 50, "thickness_mm": 2.3},
        }
        res = client.post("/api/v1/products", json=payload)
        assert res.status_code == 409


def test_reject_invalid_dimensions():
    with TestClient(app) as client:
        # Negative length
        res = client.post(
            "/api/v1/products",
            json={
                "sku": "INVALID-1",
                "name": "Negative Length",
                "profile_type": "FLAT_BAR",
                "length_mm": -6000,
                "weight_per_piece_kg": 10.0,
                "stock_qty": 5,
                "profile_parameters": {"width_mm": 50, "thickness_mm": 6},
            },
        )
        assert res.status_code == 422

        # Negative stock
        res = client.post(
            "/api/v1/products",
            json={
                "sku": "INVALID-2",
                "name": "Negative Stock",
                "profile_type": "FLAT_BAR",
                "length_mm": 6000,
                "weight_per_piece_kg": 10.0,
                "stock_qty": -5,
                "profile_parameters": {"width_mm": 50, "thickness_mm": 6},
            },
        )
        assert res.status_code == 422

        # Physically impossible thickness (thickness * 2 >= width for RHS)
        res = client.post(
            "/api/v1/products",
            json={
                "sku": "INVALID-3",
                "name": "Impossible Wall Thickness",
                "profile_type": "RHS",
                "length_mm": 6000,
                "weight_per_piece_kg": 10.0,
                "stock_qty": 5,
                "profile_parameters": {"width_mm": 50, "height_mm": 50, "thickness_mm": 30.0},
            },
        )
        assert res.status_code == 422


def test_search_and_filter_products():
    with TestClient(app) as client:
        # Search by query
        res = client.get("/api/v1/products?search=Angle")
        assert res.status_code == 200
        items = res.json()
        assert len(items) >= 1
        assert "Angle" in items[0]["name"]

        # Filter by profile type
        res_type = client.get("/api/v1/products?profile_type=WF")
        assert res_type.status_code == 200
        for item in res_type.json():
            assert item["profile_type"] == "WF"


def test_update_and_soft_delete_product():
    with TestClient(app) as client:
        # Create temp product
        payload = {
            "sku": "TEMP-FLAT-01",
            "name": "Temp Flat Bar",
            "profile_type": "FLAT_BAR",
            "length_mm": 6000,
            "weight_per_piece_kg": 15.0,
            "stock_qty": 20,
            "profile_parameters": {"width_mm": 40, "thickness_mm": 5},
        }
        res = client.post("/api/v1/products", json=payload)
        assert res.status_code == 201
        pid = res.json()["id"]

        # Update stock and weight
        patch_res = client.patch(f"/api/v1/products/{pid}", json={"stock_qty": 35, "weight_per_piece_kg": 16.5})
        assert patch_res.status_code == 200
        assert patch_res.json()["stock_qty"] == 35
        assert patch_res.json()["weight_per_piece_kg"] == 16.5

        # Soft delete
        del_res = client.delete(f"/api/v1/products/{pid}")
        assert del_res.status_code == 204

        # Verify not returned in active list
        list_res = client.get("/api/v1/products")
        active_ids = [p["id"] for p in list_res.json()]
        assert pid not in active_ids

