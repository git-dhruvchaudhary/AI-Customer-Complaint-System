"""
complaints table -- the central entity of the whole system.

Business problem: this is the record of truth for a single customer
complaint as it moves through intake -> AI analysis -> human review ->
closure. Design decisions worth calling out:

1. `complaint_number` (e.g. "CMP-2026-000123") is separate from the UUID
   `id`. QA staff and auditors refer to complaints by a human-readable
   number, never a UUID. Generated server-side, sequential per year.

2. AI-recommended fields (severity, priority, complaint_type) are stored
   as the CURRENT value on the complaint row -- but every AI run that
   produced a recommendation is preserved separately in `ai_extractions`.
   This means: the complaint always reflects the latest human-approved
   state, while the full AI reasoning history is never lost. That
   separation is what makes "AI recommended X, human overrode to Y"
   auditable rather than just overwritten and forgotten.

3. `status` drives the whole workflow state machine (see enums.py) and
   is what the Dashboard queries/filters on.
"""

import uuid
from datetime import datetime
from sqlalchemy import String, Text, DateTime, Float, ForeignKey
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.types import GUID, new_uuid

LongText = Text().with_variant(LONGTEXT(), "mysql")


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[uuid.UUID] = mapped_column(
        GUID, primary_key=True, default=new_uuid
    )
    complaint_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)

    # --- Core complaint facts (from customer / extracted by AI, human-editable) ---
    complaint_source: Mapped[str | None] = mapped_column(String(255), nullable=True)
    customer_name: Mapped[str] = mapped_column(String(255), nullable=False)
    product_name: Mapped[str] = mapped_column(String(255), nullable=False)
    product_strength_grade: Mapped[str | None] = mapped_column(String(100), nullable=True)
    batch_number: Mapped[str | None] = mapped_column(String(100), nullable=True)
    manufacturing_date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    expiry_date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    quantity_affected: Mapped[str | None] = mapped_column(String(100), nullable=True)
    complaint_date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    detailed_description: Mapped[str] = mapped_column(LongText, nullable=False)

    # --- AI-assisted classification (current, human-approved values) ---
    # Plain strings (not DB enums) on purpose: these values are set directly
    # from the frontend form / AI pipeline ("Critical", "High", "Pending
    # Triage", ...) and a strict enum column rejected anything that didn't
    # match its own separate set of lowercase values.
    complaint_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    initial_severity: Mapped[str | None] = mapped_column(String(50), nullable=True)
    priority: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ai_summary: Mapped[str | None] = mapped_column(LongText, nullable=True)

    # --- Workflow state ---
    status: Mapped[str] = mapped_column(String(50), nullable=False, default="Pending Triage")

    # Latest AI confidence for the current classification (0.0 - 1.0).
    # Surfaced in the UI so QA knows how much to scrutinize before approving.
    confidence_score: Mapped[float | None] = mapped_column(Float, nullable=True)

    # --- Ownership ---
    # Nullable: no auth session is wired into the intake flow yet.
    created_by: Mapped[uuid.UUID | None] = mapped_column(GUID, ForeignKey("users.id"), nullable=True)
    assigned_to: Mapped[uuid.UUID | None] = mapped_column(
        GUID, ForeignKey("users.id"), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # --- Relationships ---
    created_by_user = relationship("User", back_populates="created_complaints", foreign_keys=[created_by])
    assigned_to_user = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_to])
    documents = relationship("Document", back_populates="complaint", cascade="all, delete-orphan")
    ai_extractions = relationship("AIExtraction", back_populates="complaint", cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="complaint", cascade="all, delete-orphan")
