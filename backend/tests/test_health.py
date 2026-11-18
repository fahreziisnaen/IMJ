import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import engine
from sqlalchemy import inspect


def test_root_endpoint():
    with TestClient(app) as client:
        response = client.get("/")
        assert response.status_code == 200
        data = response.json()
        assert data["app"] == "IMJ Steel Loading Simulator"
        assert "version" in data
        assert data["health"] == "/api/v1/health"


def test_health_check_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["app_name"] == "IMJ Steel Loading Simulator"
        assert data["database_status"] == "connected"
        assert "timestamp" in data
        assert "db_dialect" in data


def test_database_tables_created():
    with TestClient(app):
        inspector = inspect(engine)
        tables = set(inspector.get_table_names())
        expected_tables = {
            "users",
            "products",
            "product_profiles",
            "trucks",
            "loading_sessions",
            "loading_items",
            "optimization_runs",
            "loading_audit_logs",
        }
        assert expected_tables.issubset(tables), f"Missing tables: {expected_tables - tables}"

