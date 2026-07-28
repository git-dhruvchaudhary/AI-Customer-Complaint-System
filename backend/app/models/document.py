"""
documents table.

Business problem: a complaint may arrive as a scanned letter, an email
printout, or a PDF form -- often more than one file per complaint. We
store file metadata + path (not the file bytes) in Postgres, and the
actual file on disk/object storage. `ocr_extracted_text` caches the raw
text the Document Reader Agent pulled out, so re-running downstream AI
nodes doesn't require re-reading the file from disk every time.
"""

import uuid
from datetime import datetime
from sqlalchemy import String, Text, Integer, DateTime, ForeignKey
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.types import GUID, new_uuid

# Plain TEXT on other backends (SQLite, Postgres, ...), LONGTEXT specifically
# on MySQL where the default TEXT column caps out around 65KB -- too small
# for a full extracted PDF/DOCX report.
LongText = Text().with_variant(LONGTEXT(), "mysql")


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=new_uuid)
    # Nullable: a file is uploaded during intake, BEFORE the complaint record
    # exists (the AI extraction step is what creates the form data that later
    # becomes the complaint). It gets linked once the complaint is saved.
    complaint_id: Mapped[uuid.UUID | None] = mapped_column(
        GUID, ForeignKey("complaints.id"), nullable=True
    )

    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    # 255, not 50: browsers send full MIME types like
    # "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    # (66 chars) for .docx -- 50 chars silently truncated/rejected real uploads.
    file_type: Mapped[str] = mapped_column(String(255), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    # Cached raw text pulled by the Document Reader Agent -- avoids re-parsing
    # the source file every time a downstream AI node needs the text.
    # LONGTEXT (not the plain Text/TEXT default, which caps around 65KB) --
    # real DOCX/PDF reports routinely extract well past that limit.
    ocr_extracted_text: Mapped[str | None] = mapped_column(LongText, nullable=True)

    # Nullable: no auth session is wired into the intake flow yet.
    uploaded_by: Mapped[uuid.UUID | None] = mapped_column(GUID, ForeignKey("users.id"), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship("Complaint", back_populates="documents")
