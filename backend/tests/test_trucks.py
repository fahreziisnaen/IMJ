import uuid
import pytest
from fastapi.testclient import TestClient
from app.main import app


def test_list_and_seed_trucks():
    with TestClient(app) as client:
        response = client.get("/api/v1/trucks")
        assert response.status_code == 200
        trucks = response.json()
        assert len(trucks) >= 2
        codes = [t["code"] for t in trucks]
        assert "TRK-TRONTON-12M" in codes
        assert "TRK-CDD-6M" in codes


def test_create_custom_truck():
    with TestClient(app) as client:
        unique_code = f"TRK-FUSO-{uuid.uuid4().hex[:8]}"
        payload = {
            "code": unique_code,
            "name": "Fuso Flatbed 9m",
            "bed_length_mm": 9000,
            "bed_width_mm": 2400,
            "usable_loading_height_mm": 2400,
            "max_payload_kg": 10000.0,
            "tare_weight_kg": 6000.0,
            "max_gross_weight_kg": 16000.0,
            "wheelbase_mm": 5000,
            "sidewall_height_mm": 350,
            "configuration": {"type": "flatbed_fuso"},
        }
        res = client.post("/api/v1/trucks", json=payload)
        assert res.status_code == 201
        created = res.json()
        assert created["code"] == unique_code
        assert created["bed_length_mm"] == 9000
        assert created["max_payload_kg"] == 10000.0


def test_reject_impossible_gross_weight():
    with TestClient(app) as client:
        # Gross weight (8,000 kg) is less than tare (5,000 kg) + payload (10,000 kg) = 15,000 kg
        payload = {
            "code": f"TRK-IMP-{uuid.uuid4().hex[:6]}",
            "name": "Impossible Weight Truck",
            "bed_length_mm": 8000,
            "bed_width_mm": 2400,
            "usable_loading_height_mm": 2000,
            "max_payload_kg": 10000.0,
            "tare_weight_kg": 5000.0,
            "max_gross_weight_kg": 8000.0,
        }
        res = client.post("/api/v1/trucks", json=payload)
        assert res.status_code == 422


def test_reject_non_positive_dimensions():
    with TestClient(app) as client:
        payload = {
            "code": f"TRK-NEG-{uuid.uuid4().hex[:6]}",
            "name": "Negative Dimension Truck",
            "bed_length_mm": -1000,
            "bed_width_mm": 2400,
            "usable_loading_height_mm": 2000,
            "max_payload_kg": 10000.0,
        }
        res = client.post("/api/v1/trucks", json=payload)
        assert res.status_code == 422


def test_update_and_soft_delete_truck():
    with TestClient(app) as client:
        unique_code = f"TRK-TEMP-{uuid.uuid4().hex[:8]}"
        payload = {
            "code": unique_code,
            "name": "Temporary Truck",
            "bed_length_mm": 7000,
            "bed_width_mm": 2300,
            "usable_loading_height_mm": 2200,
            "max_payload_kg": 6000.0,
            "tare_weight_kg": 4000.0,
        }
        res = client.post("/api/v1/trucks", json=payload)
        assert res.status_code == 201
        tid = res.json()["id"]

        # Update
        patch_res = client.patch(f"/api/v1/trucks/{tid}", json={"max_payload_kg": 6500.0, "name": "Updated Truck"})
        assert patch_res.status_code == 200
        assert patch_res.json()["max_payload_kg"] == 6500.0
        assert patch_res.json()["name"] == "Updated Truck"

        # Soft delete
        del_res = client.delete(f"/api/v1/trucks/{tid}")
        assert del_res.status_code == 204

        # Verify not returned
        list_res = client.get("/api/v1/trucks")
        active_ids = [t["id"] for t in list_res.json()]
        assert tid not in active_ids
