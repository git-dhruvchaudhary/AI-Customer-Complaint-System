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
