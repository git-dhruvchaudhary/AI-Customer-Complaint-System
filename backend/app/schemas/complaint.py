"""
Pydantic schemas for Complaints.

Field names here intentionally mirror the frontend form fields
(IntakeForm.jsx) exactly, and the Complaint SQLAlchemy model columns
exactly, so no translation/mapping layer is needed between the browser,
the API, and the database.
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator


class ComplaintBase(BaseModel):
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    product_strength_grade: Optional[str] = None
    batch_number: Optional[str] = None
    manufacturing_date: Optional[str] = None
    expiry_date: Optional[str] = None
    quantity_affected: Optional[str] = None
    complaint_type: Optional[str] = "Packaging Defect"
    complaint_date: Optional[str] = None
    detailed_description: str
    initial_severity: Optional[str] = "Major"
    priority: Optional[str] = "High"
    status: Optional[str] = "Pending Triage"
    ai_summary: Optional[str] = None


class ComplaintCreate(ComplaintBase):
    pass


class ComplaintUpdate(BaseModel):
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    product_strength_grade: Optional[str] = None
    batch_number: Optional[str] = None
    manufacturing_date: Optional[str] = None
    expiry_date: Optional[str] = None
    quantity_affected: Optional[str] = None
    complaint_type: Optional[str] = None
    complaint_date: Optional[str] = None
    detailed_description: Optional[str] = None
    initial_severity: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    ai_summary: Optional[str] = None



class ComplaintResponse(ComplaintBase):
    id: str
    complaint_number: str
    confidence_score: Optional[float] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    @field_validator("id", mode="before")
    @classmethod
    def _coerce_id_to_str(cls, v):
        return str(v) if v is not None else v

    class Config:
        from_attributes = True
