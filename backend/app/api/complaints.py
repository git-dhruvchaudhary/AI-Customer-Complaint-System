"""
Complaints CRUD & Lifecycle Endpoints.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.complaint import ComplaintCreate, ComplaintUpdate, ComplaintResponse
from app.services.complaint_service import (
    create_complaint,
    get_complaints,
    get_complaint_by_id,
    update_complaint,
    delete_complaint
)

router = APIRouter()


@router.get("", response_model=List[ComplaintResponse])
def list_complaints(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """Fetch all complaints."""
    return get_complaints(db, skip=skip, limit=limit)


@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(complaint_id: str, db: Session = Depends(get_db)):
    """Fetch a single complaint by ID."""
    complaint = get_complaint_by_id(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return complaint


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def save_complaint(data: ComplaintCreate, db: Session = Depends(get_db)):
    """Creates a new complaint (Human-in-the-loop approved)."""
    return create_complaint(db, data)


@router.put("/{complaint_id}", response_model=ComplaintResponse)
def edit_complaint(complaint_id: str, data: ComplaintUpdate, db: Session = Depends(get_db)):
    """Updates complaint details."""
    updated = update_complaint(db, complaint_id, data)
    if not updated:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return updated


@router.delete("/{complaint_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_complaint(complaint_id: str, db: Session = Depends(get_db)):
    """Deletes a complaint."""
    success = delete_complaint(db, complaint_id)
    if not success:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return None
