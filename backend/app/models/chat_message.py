"""
chat_messages table.

Business problem: the QA Chat Agent lets a reviewer ask questions about a
specific complaint ("has this batch had complaints before?", "summarize
the customer's description"). Each message is scoped to a complaint_id
so the conversation has full context of that complaint's data, and the
thread persists -- a QA manager can reopen a complaint days later and see
the prior AI conversation, not just the final answer.
"""

import uuid
from datetime import datetime
from sqlalchemy import Text, DateTime, ForeignKey, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.database.session import Base
from app.models.enums import ChatRole
from app.models.types import GUID, new_uuid


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=new_uuid)
    complaint_id: Mapped[uuid.UUID] = mapped_column(
        GUID, ForeignKey("complaints.id"), nullable=False
    )
    # Null when role == ASSISTANT (the AI didn't send it "as" a user).
    user_id: Mapped[uuid.UUID | None] = mapped_column(GUID, ForeignKey("users.id"), nullable=True)

    role: Mapped[ChatRole] = mapped_column(SAEnum(ChatRole, name="chat_role"), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship("Complaint", back_populates="chat_messages")
