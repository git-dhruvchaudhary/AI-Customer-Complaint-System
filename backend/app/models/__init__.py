"""
Importing every model here matters more than it looks: Alembic's
autogenerate compares `Base.metadata` against the live database. If a
model module is never imported anywhere, SQLAlchemy never registers its
table on Base.metadata, and Alembic will silently "forget" that table
exists -- generating a migration that DROPS it. This file is the single
place that guarantees every model is registered.
"""

from app.models.user import User
from app.models.complaint import Complaint
from app.models.document import Document
from app.models.ai_extraction import AIExtraction
from app.models.chat_message import ChatMessage
from app.models.audit_log import AuditLog

__all__ = ["User", "Complaint", "Document", "AIExtraction", "ChatMessage", "AuditLog"]
