"""
Shared column type helpers.

Why this file exists:
MySQL has no native UUID column type (unlike Postgres). The standard
pattern is to store UUIDs as CHAR(36) strings. Rather than repeating
`String(36)` + `default=lambda: str(uuid.uuid4())` in every single model,
this file defines it once so:
  - All six tables use IDs the exact same way.
  - If we ever move to BINARY(16) for storage efficiency later, it's a
    one-file change instead of six.
"""

import uuid
from sqlalchemy import String, TypeDecorator, CHAR


class GUID(TypeDecorator):
    """Platform-independent UUID column, stored as CHAR(36) text.

    MySQL has no native UUID type. We store the string form
    ("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx") and convert to/from
    Python's uuid.UUID at the ORM boundary, so application code still
    works with real uuid.UUID objects.
    """

    impl = CHAR(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        return str(value)

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        return uuid.UUID(value) if not isinstance(value, uuid.UUID) else value


def new_uuid() -> str:
    """Default factory for primary key columns."""
    return str(uuid.uuid4())
