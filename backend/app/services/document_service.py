"""
Document handling service layer.

Saves the uploaded file to disk AND extracts its plain-text content right
away (DOCX / PDF / TXT / EML), caching it on `ocr_extracted_text`. This is
what the AI extraction pipeline reads later -- if this step silently fails
or is skipped, the pipeline has nothing to work with and falls back to
placeholder data, which is what caused uploaded documents to be ignored.
"""

import os
import uuid
import logging
from fastapi import UploadFile
from sqlalchemy.orm import Session
from app.models.document import Document
from app.utils.config import settings

logger = logging.getLogger("ccms.document_service")


def _extract_pdf(file_path: str) -> str:
    from pypdf import PdfReader
    reader = PdfReader(file_path)
    parts = [page.extract_text() or "" for page in reader.pages]
    return "\n".join(parts).strip()


def _extract_docx(file_path: str) -> str:
    import docx
    document = docx.Document(file_path)
    parts = [p.text for p in document.paragraphs if p.text]
    # Include table cell text too -- complaint forms are often tables.
    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                if cell.text:
                    parts.append(cell.text)
    return "\n".join(parts).strip()


def _extract_plain_text(content: bytes) -> str:
    """Handles .txt and .eml. For .eml this is intentionally simple (no MIME
    parsing) -- good enough to grab the visible headers/body for the AI
    extraction step; production-grade email parsing is out of scope per the
    assignment brief."""
    for encoding in ("utf-8", "latin-1"):
        try:
            return content.decode(encoding).strip()
        except UnicodeDecodeError:
            continue
    return ""


def _extract_text(file_path: str, filename: str, content: bytes) -> str:
    """Extracts plain text from an uploaded complaint document so the AI
    pipeline has something to read. Supports PDF, DOCX, TXT, and EML --
    production-grade OCR/MIME parsing is explicitly out of scope per the
    assignment brief, so scanned-image PDFs and multipart EMLs are not
    handled beyond what pypdf / plain decoding gives us."""
    ext = os.path.splitext(filename)[1].lower()

    try:
        if ext == ".pdf":
            return _extract_pdf(file_path)
        elif ext == ".docx":
            return _extract_docx(file_path)
        elif ext in (".txt", ".eml"):
            return _extract_plain_text(content)
        else:
            logger.warning(f"Unsupported file extension '{ext}' for '{filename}'")
            return ""
    except Exception as e:
        logger.warning(f"Text extraction failed for '{filename}': {e}")
        return ""


async def save_uploaded_document(db: Session, file: UploadFile) -> Document:
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    unique_filename = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    extracted_text = _extract_text(file_path, file.filename, content)

    doc = Document(
        file_name=file.filename,
        file_path=file_path,
        file_type=file.content_type or "application/octet-stream",
        file_size_bytes=len(content),
        ocr_extracted_text=extracted_text,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc
