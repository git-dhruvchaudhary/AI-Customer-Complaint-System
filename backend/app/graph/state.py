"""
LangGraph Complaint Extraction State.
"""

from typing import TypedDict, Optional, Dict, Any, List


class ComplaintState(TypedDict):
    raw_document_text: str
    file_path: Optional[str]
    document_id: Optional[str]
    
    extracted_fields: Dict[str, Any]
    confidence_scores: Dict[str, float]
    missing_fields: List[str]
    
    complaint_type: str
    severity: str
    priority: str

    # Cache for the single combined Groq call made in the classification
    # node (type + severity + priority + rationale in one round trip).
    # Downstream nodes (severity/priority/explanation) read from this
    # instead of re-calling the LLM. None if the LLM call failed and the
    # rule-based fallback was used instead.
    ai_risk_assessment: Optional[Dict[str, Any]]

    reasoning: Dict[str, str]
    model_used: str
    final_output: Dict[str, Any]
