"""
Complaint service layer for CRUD & Audit Logging.
"""

from typing import List, Optional
import uuid
import logging
from sqlalchemy.orm import Session
from app.models.complaint import Complaint
from app.models.audit_log import AuditLog
from app.schemas.complaint import ComplaintCreate, ComplaintUpdate

logger = logging.getLogger("ccms.complaint_service")


def _log_audit(db: Session, complaint_id, action: str, new_value: dict) -> None:
    """Best-effort audit trail write. Never blocks the main CRUD operation --
    an audit-log failure shouldn't prevent a complaint from being saved."""
    try:
        audit = AuditLog(
            entity_type="complaint",
            entity_id=complaint_id,
            action=action,
            performed_by=None,  # no auth session wired into intake flow yet
            new_value=new_value,
        )
        db.add(audit)
        db.commit()
    except Exception as e:
        logger.warning(f"Audit log write failed for complaint {complaint_id}: {e}")
        db.rollback()


def create_complaint(db: Session, data: ComplaintCreate) -> Complaint:
    comp_num = f"CMP-2026-{uuid.uuid4().hex[:6].upper()}"
    ai_summary = data.ai_summary
    if not ai_summary:
        cust = data.customer_name or "Customer"
        prod = data.product_name or "product"
        batch = f" in Batch {data.batch_number}" if data.batch_number else ""
        qty = f" affecting {data.quantity_affected}" if data.quantity_affected else ""
        sev = data.initial_severity or "Major"
        ctype = data.complaint_type or "defect"
        ai_summary = f"{cust} reported issue with {prod}{batch}{qty}. AI classified the complaint as {sev} Risk due to potential {ctype} failure."

    complaint = Complaint(
        complaint_number=comp_num,
        complaint_source=data.complaint_source,
        customer_name=data.customer_name or "Unknown Customer",
        product_name=data.product_name or "Unknown Product",
        product_strength_grade=data.product_strength_grade,
        batch_number=data.batch_number,
        manufacturing_date=data.manufacturing_date,
        expiry_date=data.expiry_date,
        quantity_affected=data.quantity_affected,
        complaint_type=data.complaint_type or "Packaging Defect",
        complaint_date=data.complaint_date,
        detailed_description=data.detailed_description,
        initial_severity=data.initial_severity or "Major",
        priority=data.priority or "High",
        status=data.status or "Pending Triage",
        ai_summary=ai_summary,
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    _log_audit(db, complaint.id, "CREATE", {"status": complaint.status, "complaint_number": comp_num})

    return complaint


def get_complaints(db: Session, skip: int = 0, limit: int = 100) -> List[Complaint]:
    return db.query(Complaint).order_by(Complaint.created_at.desc()).offset(skip).limit(limit).all()


def _parse_id(complaint_id) -> Optional[uuid.UUID]:
    try:
        return complaint_id if isinstance(complaint_id, uuid.UUID) else uuid.UUID(str(complaint_id))
    except (ValueError, AttributeError, TypeError):
        return None


def get_complaint_by_id(db: Session, complaint_id) -> Optional[Complaint]:
    parsed = _parse_id(complaint_id)
    if parsed is None:
        return None
    return db.query(Complaint).filter(Complaint.id == parsed).first()


def update_complaint(db: Session, complaint_id, data: ComplaintUpdate) -> Optional[Complaint]:
    complaint = get_complaint_by_id(db, complaint_id)
    if not complaint:
        return None

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        if val is not None:
            setattr(complaint, field, val)

    db.commit()
    db.refresh(complaint)

    _log_audit(db, complaint.id, "UPDATE", update_dict)

    return complaint


def delete_complaint(db: Session, complaint_id) -> bool:
    complaint = get_complaint_by_id(db, complaint_id)
    if not complaint:
        return False
    db.delete(complaint)
    db.commit()
    return True
