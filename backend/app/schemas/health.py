from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(..., description="Overall service status (healthy/degraded)")
    app_name: str = Field(..., description="Application name")
    version: str = Field(..., description="Application version")
    environment: str = Field(..., description="Runtime environment")
    database_status: str = Field(..., description="Database connection status (connected/disconnected)")
    db_dialect: str = Field(..., description="SQL database dialect")
    timestamp: datetime = Field(..., description="Current server UTC timestamp")


class TableCounts(BaseModel):
    products: int
    trucks: int
    loading_sessions: int
    audit_logs: int


class DiagnosticsResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str
    database_status: str
    db_dialect: str
    database_size_bytes: Optional[int] = None
    table_counts: TableCounts
    server_time: datetime


