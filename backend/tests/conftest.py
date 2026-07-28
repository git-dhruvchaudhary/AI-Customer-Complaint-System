"""
Shared pytest fixtures.

These tests intentionally avoid requiring a real MySQL instance or a real
Groq API key -- they exercise the offline/rule-based fallback paths (which
is exactly what runs in CI or on a machine without those configured), plus
a couple of DB-backed tests against an in-memory SQLite database.
"""

import os
import sys

# Make `app` importable when running `pytest` from the backend/ directory.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


@pytest.fixture()
def sqlite_session():
    """A fresh in-memory SQLite DB per test, with all models registered.
    GUID columns are stored as CHAR(36) (see app/models/types.py), which
    SQLite supports fine, so the real models work here without MySQL."""
    from app.database.session import Base
    import app.models  # noqa: F401 -- registers all models on Base.metadata

    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
