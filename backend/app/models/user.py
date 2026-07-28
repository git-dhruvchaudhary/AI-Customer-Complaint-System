"""
users table.

Business problem: QA teams have role-based responsibilities -- an Analyst
intakes and reviews complaints, a QA Manager approves/escalates, an Admin
manages users, a Viewer (e.g. auditor) only reads. Baking `role` into the
user record (rather than a separate permissions table) keeps auth simple
for v2.0 while still being enforceable at the API layer via dependency
checks like `require_role(UserRole.QA_MANAGER)`.
"""

import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, DateTime, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.enums import UserRole
from app.models.types import GUID, new_uuid


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        GUID, primary_key=True, default=new_uuid
    )
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SAEnum(UserRole, name="user_role"), nullable=False, default=UserRole.QA_ANALYST
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Complaints this user created / is assigned to.
    created_complaints = relationship(
        "Complaint", back_populates="created_by_user", foreign_keys="Complaint.created_by"
    )
    assigned_complaints = relationship(
        "Complaint", back_populates="assigned_to_user", foreign_keys="Complaint.assigned_to"
    )
