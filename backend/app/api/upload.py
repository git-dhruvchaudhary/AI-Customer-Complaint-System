"""
Document Upload Endpoint.
"""

import os
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.services.document_service import save_uploaded_document

router = APIRouter()

ALLOWED_EXTENSIONS = (".pdf", ".docx", ".txt", ".eml")


@router.post("/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Uploads a document file (PDF/DOCX/TXT/EML), extracts its text, and stores metadata."""
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    ext = os.path.splitext(file.filename.lower())[1]
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}.",
        )

    doc = await save_uploaded_document(db, file)
    return {
        "document_id": str(doc.id),
        "filename": doc.file_name,
        "file_path": doc.file_path,
        "file_size": doc.file_size_bytes,
        "extracted_text_preview": (doc.ocr_extracted_text or "")[:500],
        "extraction_succeeded": bool(doc.ocr_extracted_text),
    }
