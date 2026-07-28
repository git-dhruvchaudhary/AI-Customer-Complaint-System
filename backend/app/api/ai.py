"""
AI Extraction and QA Assistant Chat Endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.ai import (
    ExtractRequest,
    ExtractionResultResponse,
    ChatRequest,
    ChatResponse,
    ComplaintInsightsResponse,
)
from app.services.ai_service import process_ai_extraction, handle_qa_chat, get_complaint_insights

router = APIRouter()


@router.post("/extract", response_model=ExtractionResultResponse)
def extract_ai_data(request: ExtractRequest, db: Session = Depends(get_db)):
    """Triggers the 8-node LangGraph pipeline for complaint document analysis."""
    return process_ai_extraction(db, request)


@router.post("/chat", response_model=ChatResponse)
def ai_qa_chat(request: ChatRequest, db: Session = Depends(get_db)):
    """Contextual QA Assistant answering complaint questions."""
    return handle_qa_chat(db, request)


@router.post("/insights/{complaint_id}", response_model=ComplaintInsightsResponse)
def refresh_complaint_insights(complaint_id: str, db: Session = Depends(get_db)):
    """Bonus feature: regenerate root-cause hypothesis, CAPA recommendation,
    and duplicate/clustering check for an already-saved complaint -- useful
    after a QA reviewer edits fields on the review page, since the initial
    AI run happened before those edits."""
    try:
        return get_complaint_insights(db, complaint_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
