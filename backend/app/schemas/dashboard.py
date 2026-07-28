"""
Pydantic schemas for Dashboard Metrics.
"""

from typing import Dict, List, Any
from pydantic import BaseModel


class DashboardMetricsResponse(BaseModel):
    total_complaints: int = 0
    high_priority: int = 0
    medium_priority: int = 0
    low_priority: int = 0
    critical_risk: int = 0
    major_risk: int = 0
    minor_risk: int = 0
