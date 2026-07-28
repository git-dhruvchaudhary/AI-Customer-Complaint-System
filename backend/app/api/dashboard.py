"""
Dashboard Analytics API Endpoint.
"""

from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.complaint import Complaint
from app.schemas.dashboard import DashboardMetricsResponse

router = APIRouter()


@router.get("", response_model=DashboardMetricsResponse)
def get_dashboard_metrics(db: Session = Depends(get_db)):
    """Computes real database metrics for top dashboard section."""
    complaints = db.query(Complaint).all()
    total = len(complaints)

    high_prio = sum(1 for c in complaints if str(c.priority or "").lower() == "high")
    med_prio = sum(1 for c in complaints if str(c.priority or "").lower() == "medium")
    low_prio = sum(1 for c in complaints if str(c.priority or "").lower() == "low")

    crit_risk = sum(1 for c in complaints if str(c.initial_severity or "").lower() == "critical")
    maj_risk = sum(1 for c in complaints if str(c.initial_severity or "").lower() == "major")
    min_risk = sum(1 for c in complaints if str(c.initial_severity or "").lower() == "minor")

    return DashboardMetricsResponse(
        total_complaints=total,
        high_priority=high_prio,
        medium_priority=med_prio,
        low_priority=low_prio,
        critical_risk=crit_risk,
        major_risk=maj_risk,
        minor_risk=min_risk,
    )
