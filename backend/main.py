"""
Application entrypoint for AI Customer Complaint Management System V2.0.

Run locally with:
    uvicorn main:app --reload --port 8000
"""

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import api_router
from app.utils.config import settings
from app.database.session import engine, Base
# Import all models to register with Base.metadata
import app.models

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("ccms")

app = FastAPI(
    title="AI Customer Complaint Management System",
    description=(
        "Enterprise AI-powered complaint management system for the "
        "pharmaceutical industry. Automates complaint intake, assists "
        "QA teams with AI-powered analysis, and supports human-in-the-loop "
        "validation with full regulatory audit trails."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


@app.on_event("startup")
def on_startup() -> None:
    logger.info("CCMS backend starting up (model=%s)", settings.DEFAULT_AI_MODEL)
    try:
        logger.info("Ensuring MySQL database tables are initialized...")
        Base.metadata.create_all(bind=engine)

        # Auto-migrate schema changes for existing tables
        from sqlalchemy import text
        with engine.connect() as conn:
            col_check = conn.execute(text("SHOW COLUMNS FROM complaints LIKE 'ai_summary'"))
            if not col_check.fetchone():
                logger.info("Auto-migrating: Adding missing 'ai_summary' column to complaints table...")
                conn.execute(text("ALTER TABLE complaints ADD COLUMN ai_summary LONGTEXT NULL"))
                conn.commit()

        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning("Could not auto-create database tables (MySQL offline or invalid credentials?): %s", e)


@app.get("/health", tags=["system"])
def health_check() -> dict:
    return {"status": "ok", "service": "ccms-backend", "version": "2.0.0"}
