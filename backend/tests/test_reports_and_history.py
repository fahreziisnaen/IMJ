import pytest
from fastapi.testclient import TestClient
from app.main import app


def test_pdf_xlsx_csv_reports_and_audit_flow():
    with TestClient(app) as client:
        # 1. Fetch available truck & product
        trucks = client.get("/api/v1/trucks").json()
        truck = trucks[0]

        products = client.get("/api/v1/products").json()
        prod = products[0]

        # 2. Create loading session
        create_payload = {
            "truck_id": truck["id"],
            "mode": "manual",
            "items": [
                {
                    "product_id": prod["id"],
                    "product_snapshot": prod,
                    "quantity": 5,
                    "position_x_mm": 0,
                    "position_y_mm": 0,
                    "position_z_mm": 0,
                    "rotation_code": "R0",
                }
            ],
        }
        create_res = client.post("/api/v1/loading-sessions", json=create_payload)
        assert create_res.status_code == 201
        session = create_res.json()
        session_id = session["id"]

        # 3. Test PDF report download
        pdf_res = client.get(f"/api/v1/loading-sessions/{session_id}/report?format=pdf")
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content.startswith(b"%PDF")
        assert len(pdf_res.content) > 1000

        # 4. Test XLSX report download
        xlsx_res = client.get(f"/api/v1/loading-sessions/{session_id}/report?format=xlsx")
        assert xlsx_res.status_code == 200
        assert "spreadsheetml" in xlsx_res.headers["content-type"]
        assert xlsx_res.content.startswith(b"PK\x03\x04")  # Standard ZIP signature for XLSX
        assert len(xlsx_res.content) > 1000

        # 5. Test CSV report download
        csv_res = client.get(f"/api/v1/loading-sessions/{session_id}/report?format=csv")
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers["content-type"]
        assert prod["sku"] in csv_res.text

        # 6. Test Audit Logs
        audit_res = client.get(f"/api/v1/loading-sessions/{session_id}/audit-logs")
        assert audit_res.status_code == 200
        logs = audit_res.json()
        assert len(logs) >= 1
        actions = [l["action"] for l in logs]
        assert "SESSION_CREATED" in actions
