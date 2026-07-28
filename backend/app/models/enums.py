"""
Shared enums.

Why this file exists:
Severity, priority, and status values appear in the database, the AI
recommendation payloads, the API schemas, AND the frontend dropdowns.
If each layer defines its own strings, they drift out of sync (e.g.
backend uses "High" but frontend sends "high" -> silent bugs).

Defining them once here as Python enums, and reusing the SAME enum in
SQLAlchemy models (as native Postgres ENUM types) and Pydantic schemas,
guarantees the whole stack agrees on valid values. Invalid values are
rejected at the database level, not just the API level -- this matters
in a regulated system where data integrity has to be enforced everywhere,
not just trusted to the API layer.
"""

import enum


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    QA_MANAGER = "qa_manager"
    QA_ANALYST = "qa_analyst"
    VIEWER = "viewer"


class ComplaintStatus(str, enum.Enum):
    NEW = "new"
    AI_PROCESSING = "ai_processing"
    AI_PROCESSED = "ai_processed"
    HUMAN_REVIEW = "human_review"
    APPROVED = "approved"
    ESCALATED = "escalated"
    CLOSED = "closed"


class Severity(str, enum.Enum):
    CRITICAL = "critical"
    MAJOR = "major"
    MINOR = "minor"


class Priority(str, enum.Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class ChatRole(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"
