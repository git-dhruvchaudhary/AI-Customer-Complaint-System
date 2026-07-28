"""
API router aggregator.
"""

from fastapi import APIRouter
from app.api.auth import router as auth_router
from app.api.complaints import router as complaints_router
from app.api.upload import router as upload_router
from app.api.ai import router as ai_router
from app.api.dashboard import router as dashboard_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["auth"])
api_router.include_router(complaints_router, prefix="/complaints", tags=["complaints"])
api_router.include_router(upload_router, tags=["documents"])
api_router.include_router(ai_router, prefix="/ai", tags=["ai"])
api_router.include_router(dashboard_router, prefix="/dashboard", tags=["dashboard"])
