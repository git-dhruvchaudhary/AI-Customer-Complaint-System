"""initial schema: users, complaints, documents, ai_extractions, chat_messages, audit_logs

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-07-27

Why this migration is hand-written instead of `alembic revision --autogenerate`:
autogenerate needs a live connection to the target database to diff against
Base.metadata. This is the FIRST migration (empty database -> full schema),
so the diff is simply "every table in app/models" -- there is nothing to
compare against yet. Every table, column, type, and constraint below is a
direct 1:1 mirror of the SQLAlchemy models in app/models/, so running this
is equivalent to what autogenerate would have produced.

Table creation order matters: MySQL enforces FK constraints at creation
time, so parents (users) must exist before children (complaints), and
complaints before documents/ai_extractions/chat_messages.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from app.models.types import GUID
from app.models.enums import UserRole, ComplaintStatus, Severity, Priority, ChatRole


# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # --- users (no FK dependencies -- created first) ---
    op.create_table(
        "users",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("full_name", sa.String(255), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column(
            "role",
            sa.Enum(UserRole, name="user_role"),
            nullable=False,
            server_default=UserRole.QA_ANALYST.value,
        ),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # --- complaints (depends on: users) ---
    op.create_table(
        "complaints",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("complaint_number", sa.String(50), nullable=False),
        sa.Column("customer_name", sa.String(255), nullable=False),
        sa.Column("product_name", sa.String(255), nullable=False),
        sa.Column("batch_number", sa.String(100), nullable=True),
        sa.Column("complaint_description", sa.Text, nullable=False),
        sa.Column("complaint_type", sa.String(100), nullable=True),
        sa.Column("severity", sa.Enum(Severity, name="severity"), nullable=True),
        sa.Column("priority", sa.Enum(Priority, name="priority"), nullable=True),
        sa.Column(
            "status",
            sa.Enum(ComplaintStatus, name="complaint_status"),
            nullable=False,
            server_default=ComplaintStatus.NEW.value,
        ),
        sa.Column("confidence_score", sa.Float, nullable=True),
        sa.Column("created_by", GUID(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("assigned_to", GUID(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
        ),
        sa.Column("closed_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "ix_complaints_complaint_number", "complaints", ["complaint_number"], unique=True
    )

    # --- documents (depends on: complaints, users) ---
    op.create_table(
        "documents",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("complaint_id", GUID(), sa.ForeignKey("complaints.id"), nullable=False),
        sa.Column("file_name", sa.String(255), nullable=False),
        sa.Column("file_path", sa.String(500), nullable=False),
        sa.Column("file_type", sa.String(50), nullable=False),
        sa.Column("file_size_bytes", sa.Integer, nullable=False),
        sa.Column("ocr_extracted_text", sa.Text, nullable=True),
        sa.Column("uploaded_by", GUID(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # --- ai_extractions (depends on: complaints, documents) ---
    op.create_table(
        "ai_extractions",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("complaint_id", GUID(), sa.ForeignKey("complaints.id"), nullable=False),
        sa.Column("document_id", GUID(), sa.ForeignKey("documents.id"), nullable=True),
        sa.Column("extracted_fields", sa.JSON, nullable=False),
        sa.Column("validation_result", sa.JSON, nullable=False),
        sa.Column("confidence_scores", sa.JSON, nullable=False),
        sa.Column("classification", sa.String(100), nullable=True),
        sa.Column("severity_recommendation", sa.String(50), nullable=True),
        sa.Column("priority_recommendation", sa.String(50), nullable=True),
        sa.Column("explanation", sa.Text, nullable=True),
        sa.Column("model_used", sa.String(100), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # --- chat_messages (depends on: complaints, users) ---
    op.create_table(
        "chat_messages",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("complaint_id", GUID(), sa.ForeignKey("complaints.id"), nullable=False),
        sa.Column("user_id", GUID(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("role", sa.Enum(ChatRole, name="chat_role"), nullable=False),
        sa.Column("message", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # --- audit_logs (depends on: users) ---
    op.create_table(
        "audit_logs",
        sa.Column("id", GUID(), primary_key=True),
        sa.Column("entity_type", sa.String(50), nullable=False),
        sa.Column("entity_id", GUID(), nullable=False),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("performed_by", GUID(), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("old_value", sa.JSON, nullable=True),
        sa.Column("new_value", sa.JSON, nullable=True),
        sa.Column("timestamp", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_audit_logs_entity_type", "audit_logs", ["entity_type"])
    op.create_index("ix_audit_logs_entity_id", "audit_logs", ["entity_id"])
    op.create_index("ix_audit_logs_timestamp", "audit_logs", ["timestamp"])


def downgrade() -> None:
    # Drop in reverse dependency order -- children before parents.
    op.drop_table("audit_logs")
    op.drop_table("chat_messages")
    op.drop_table("ai_extractions")
    op.drop_table("documents")
    op.drop_table("complaints")
    op.drop_table("users")
