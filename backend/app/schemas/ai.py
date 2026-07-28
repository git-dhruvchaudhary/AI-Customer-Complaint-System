"""
Pydantic schemas for AI Extraction and Chat.
"""

from typing import Optional, Dict, Any, List
from pydantic import BaseModel


class ExtractRequest(BaseModel):
    document_id: Optional[str] = None
    raw_text: Optional[str] = None


# Field names mirror the frontend intake form exactly (see IntakeForm.jsx /
# ComplaintBase schema) so the AI response can populate the form directly
# with no translation layer. Defaults are None, not sample data -- a field
# the AI couldn't find should show up as "Not Extracted" in the UI, not as
# a fake value that looks like it came from the document.
class ExtractedFields(BaseModel):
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


class AIReasoning(BaseModel):
    classification: Optional[str] = None
    severity: Optional[str] = None
    priority: Optional[str] = None


class ExtractionResultResponse(BaseModel):
    extracted_fields: ExtractedFields
    confidence_scores: Dict[str, float] = {}
    reasoning: AIReasoning
    missing_fields: List[str] = []
    completeness_score: float = 100.0
    duplicate_complaints: List[Dict[str, Any]] = []
    ai_summary: Optional[str] = None
    root_cause_suggestion: Optional[str] = None
    capa_recommendation: Optional[str] = None
    similar_complaints_count: int = 0
    model_used: str = "gemma2-9b-it"


class ComplaintInsightsResponse(BaseModel):
    """Response for re-running AI insights (root cause + CAPA + duplicate
    check) against an already-saved, possibly human-edited complaint."""
    root_cause_suggestion: str
    capa_recommendation: str
    duplicate_complaints: List[Dict[str, Any]] = []
    model_used: str = "gemma2-9b-it"


class ChatRequest(BaseModel):
    message: str
    current_form: Optional[Dict[str, Any]] = None
    context_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    updated_fields: Optional[Dict[str, Any]] = None

