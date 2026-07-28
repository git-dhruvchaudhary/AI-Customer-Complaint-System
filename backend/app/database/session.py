"""
Database session management.

Why this file exists:
Enterprise apps must never scatter raw `create_engine()` calls across the
codebase. Centralizing the engine + session factory here means:
  - Connection pooling is configured once, correctly.
  - Every request gets an isolated Session (no cross-request state leaks).
  - Swapping databases (e.g. Postgres -> a read replica) is a one-file change.

Pattern used: FastAPI dependency injection via `get_db()`. Each request gets
its own SQLAlchemy Session, which is guaranteed to close even if the request
raises an exception (the `finally` block).
"""

import re
import logging
import pymysql
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.utils.config import settings

logger = logging.getLogger("ccms.database")


def _ensure_database_exists(db_url: str) -> None:
    """Automatically creates the target MySQL database if it does not exist."""
    match = re.match(r"mysql\+pymysql://([^:]+):([^@]+)@([^:/]+)(?::(\d+))?/(.+)", db_url)
    if not match:
        return
    user, password, host, port, db_name = match.groups()
    port = int(port) if port else 3306
    try:
        conn = pymysql.connect(host=host, port=port, user=user, password=password)
        with conn.cursor() as cursor:
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}`;")
        conn.close()
        logger.info("Successfully verified/created MySQL database '%s'.", db_name)
    except Exception as e:
        logger.warning("Could not auto-create database '%s': %s", db_name, e)


# Ensure database exists before initializing engine
_ensure_database_exists(settings.DATABASE_URL)

# pool_pre_ping avoids "server closed the connection unexpectedly" errors
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """All ORM models inherit from this. Alembic's env.py points at
    Base.metadata to autogenerate migrations from model changes."""
    pass


def get_db():
    """FastAPI dependency: `db: Session = Depends(get_db)` in any route."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
