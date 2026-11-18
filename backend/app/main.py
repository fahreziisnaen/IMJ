import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.api.v1.api import api_router
from app.services.product_service import seed_default_products
from app.services.truck_service import seed_default_trucks
# Import models to ensure they are registered with Base.metadata
import app.models

logging.basicConfig(level=settings.LOG_LEVEL)
logger = logging.getLogger("imj_backend")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables exist in configured database
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    
    # Seed initial demonstration data
    db = SessionLocal()
    try:
        seed_default_products(db)
        seed_default_trucks(db)
        logger.info("Default seed data initialized.")
    except Exception as exc:
        logger.error(f"Failed to seed demo data: {exc}")
    finally:
        db.close()
    yield
    # Shutdown
    logger.info("Shutting down IMJ backend...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Operational Planning & 3D Steel Loading Simulator API for PT Indo Multi Jaya Steel",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if isinstance(settings.CORS_ORIGINS, list) else [settings.CORS_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include v1 API routes
app.include_router(api_router, prefix="/api/v1")


@app.get("/", tags=["Root"])
def read_root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "api_v1": "/api/v1",
        "docs": "/docs",
        "health": "/api/v1/health",
    }

