"""
audit_logs table -- regulatory traceability backbone.

Business problem: pharma QMS audits (FDA 21 CFR Part 11 style) require
answering "who changed this field, from what, to what, and when" for any
record, at any time. A single generic audit table -- rather than a
per-entity `complaint_audit`, `user_audit`, etc. -- means:
  - New entities (future tables) get auditing for free, no new table.
  - Auditors/compliance dashboards can query ALL system activity from
    one place, not join across N audit tables.

`entity_type` + `entity_id` form a polymorphic reference (e.g.
entity_type="complaint", entity_id=<complaint UUID>) instead of a real FK,
since a FK can't point at "whichever table entity_type names". The
trade-off (no DB-level referential integrity on this column) is standard
and accepted practice for audit-log tables.

`performed_by` is nullable because some actions are system/AI-initiated
(e.g. "AI recommended severity: Critical") rather than a human action.
"""

import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.types import GUID, new_uuid


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=new_uuid)

    entity_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # "complaint", "user", ...
    entity_id: Mapped[uuid.UUID] = mapped_column(GUID, nullable=False, index=True)

    action: Mapped[str] = mapped_column(String(100), nullable=False)  # "created", "status_changed", ...
    performed_by: Mapped[uuid.UUID | None] = mapped_column(GUID, ForeignKey("users.id"), nullable=True)

    old_value: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    new_value: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
