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
