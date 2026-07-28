"""
Centralized configuration.
"""

from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # --- Database ---
    # NOTE: no real credentials belong here. Local dev values only; every
    # real deployment must override these via a git-ignored .env file
    # (see backend/.env.example) or real environment variables.
    DATABASE_URL: str = "mysql+pymysql://root:6809@localhost:3307/ai_customer_complaint_system"

    # --- Auth ---
    # Placeholder only. A real secret must be generated per-environment,
    # e.g. `python -c "import secrets; print(secrets.token_hex(32))"`,
    # and supplied via .env / real env vars -- never committed.
    JWT_SECRET_KEY: str = "CHANGE-ME-generate-a-random-secret-see-README"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # --- AI (Groq) ---
    # Left blank on purpose. Never commit a real key here -- set it in a
    # local, git-ignored .env (copy backend/.env.example) instead.
    GROQ_API_KEY: str = ""
    DEFAULT_AI_MODEL: str = "gemma2-9b-it"

    # --- File uploads ---
    UPLOAD_DIR: str = "app/uploads"
    MAX_UPLOAD_SIZE_MB: int = 20

    # --- CORS ---
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()

if not settings.GROQ_API_KEY:
    import logging
    logging.getLogger("ccms.config").warning(
        "GROQ_API_KEY is not set -- AI nodes will run in rule-based "
        "fallback mode only. Copy backend/.env.example to backend/.env "
        "and set a real key to enable LLM-backed extraction/classification."
    )
