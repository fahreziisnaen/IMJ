from fastapi import APIRouter
from app.api.v1.endpoints import health, products, trucks

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health"])
api_router.include_router(products.router, prefix="/products", tags=["Steel Products"])
api_router.include_router(trucks.router, prefix="/trucks", tags=["Custom Trucks"])

