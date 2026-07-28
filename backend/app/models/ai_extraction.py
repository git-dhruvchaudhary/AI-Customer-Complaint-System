"""
ai_extractions table -- this is what makes the system "Explainable AI"
rather than a black box.

Business problem: regulators and QA managers need to know WHY the AI
suggested a severity or classification, not just what it suggested.
They also need to know if a human overrode the AI. So every time the
LangGraph pipeline runs on a complaint, we INSERT a new row here rather
than updating one -- the full history of AI runs for a complaint is
preserved forever, even after a human edits the final complaint record.

`extracted_fields`, `validation_result`, and `confidence_scores` use the
JSON column type rather than separate columns because:
  - The extraction schema may evolve (new fields added) without a
    migration every time.
  - MySQL's JSON type is still queryable (via `->` / `->>` / JSON_EXTRACT),
    even though it lacks Postgres JSONB's binary indexing. Acceptable
    trade-off at this scale -- see the schema-design discussion.
  - Each field's own confidence score needs to live next to it, and a
    flat column-per-field design would make that awkward.
"""

import uuid
from datetime import datetime
from sqlalchemy import String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.types import GUID, new_uuid


class AIExtraction(Base):
    __tablename__ = "ai_extractions"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=new_uuid)
    complaint_id: Mapped[uuid.UUID | None] = mapped_column(
        GUID, ForeignKey("complaints.id"), nullable=True
    )
    document_id: Mapped[uuid.UUID | None] = mapped_column(
        GUID, ForeignKey("documents.id"), nullable=True
    )

    # Structured fields the Information Extraction Agent pulled out:
    # {"customer_name": "...", "product": "...", "batch_number": "...", ...}
    extracted_fields: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Output of the Validation Agent:
    # {"missing_fields": [...], "suspicious_values": [...], "is_valid": bool}
    validation_result: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Per-field confidence, 0.0-1.0: {"batch_number": 0.62, "customer_name": 0.97, ...}
    confidence_scores: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    classification: Mapped[str | None] = mapped_column(String(100), nullable=True)
    severity_recommendation: Mapped[str | None] = mapped_column(String(50), nullable=True)
    priority_recommendation: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # Human-readable reasoning from the Explanation Agent -- shown directly
    # in the UI next to each AI suggestion ("why did the AI say Critical?").
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)

    model_used: Mapped[str] = mapped_column(String(100), nullable=False)  # e.g. "gemma2-9b-it"
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship("Complaint", back_populates="ai_extractions")
