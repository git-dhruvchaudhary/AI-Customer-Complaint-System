"""
Database seeding script to populate initial GxP demo records into MySQL.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import uuid
from datetime import datetime
from passlib.context import CryptContext
from app.database.session import SessionLocal
from app.models.user import User
from app.models.complaint import Complaint
from app.models.ai_extraction import AIExtraction
from app.models.audit_log import AuditLog
from app.models.enums import UserRole

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

def seed_database():
    db = SessionLocal()
    try:
        # Check if users exist
        existing_user = db.query(User).filter_by(email="s.jenkins@pharmaqms.com").first()
        if not existing_user:
            print("Seeding initial QA Analyst user...")
            analyst = User(
                id=uuid.uuid4(),
                full_name="Dr. Sarah Jenkins",
                email="s.jenkins@pharmaqms.com",
                hashed_password=pwd_context.hash("Password123!"),
                role=UserRole.QA_ANALYST,
                is_active=True
            )
            db.add(analyst)
            db.commit()
            db.refresh(analyst)
            user_id = analyst.id
            print(f"Created QA Analyst: {analyst.email} (ID: {user_id})")
        else:
            user_id = existing_user.id
            print(f"QA Analyst user already exists: {existing_user.email}")

        # Check if complaints exist
        existing_complaint = db.query(Complaint).filter_by(complaint_number="CMP-2026-000104").first()
        if not existing_complaint:
            print("Seeding initial pharmaceutical complaint records...")
            cmp1 = Complaint(
                id=uuid.uuid4(),
                complaint_number="CMP-2026-000104",
                complaint_source="Hospital QA - Metro Health",
                customer_name="Metro Health Systems - Central Hospital Pharmacy",
                product_name="Amoxicillin 500mg Capsules",
                product_strength_grade="500mg USP Grade",
                batch_number="LOT-B8942-01",
                manufacturing_date="2025-11-15",
                expiry_date="2027-11-14",
                quantity_affected="250 kg / 500 Unit Cartons",
                complaint_date="2026-07-24",
                detailed_description="Observed dissolution rate failure during routine batch audit. Active ingredient release rate delayed beyond USP spec limit (Q >= 80%).",
                complaint_type="Potency Variance / Dissolution Delay",
                initial_severity="Critical",
                priority="High",
                status="Under Investigation",
                confidence_score=0.94,
                created_by=user_id,
                assigned_to=user_id
            )

            cmp2 = Complaint(
                id=uuid.uuid4(),
                complaint_number="CMP-2026-000103",
                complaint_source="Distributor Complaint Portal",
                customer_name="Apex Pharma Distributors",
                product_name="Paracetamol 650mg Tablets",
                product_strength_grade="650mg USP",
                batch_number="LOT-P4012-09",
                manufacturing_date="2025-08-10",
                expiry_date="2028-08-09",
                quantity_affected="120 Boxes",
                complaint_date="2026-07-22",
                detailed_description="Outer blister foil pinhole defect detected during distribution inspection.",
                complaint_type="Packaging / Blister Seal Defect",
                initial_severity="Minor",
                priority="Medium",
                status="Pending Triage",
                confidence_score=0.98,
                created_by=user_id,
                assigned_to=user_id
            )
            db.add(cmp1)
            db.add(cmp2)
            db.commit()
            db.refresh(cmp1)
            print("Seeded demo complaints CMP-2026-000104 and CMP-2026-000103.")

            # Seed AI Extraction record
            extraction = AIExtraction(
                id=uuid.uuid4(),
                complaint_id=cmp1.id,
                extracted_fields={
                    "customer_name": "Metro Health Systems",
                    "product_name": "Amoxicillin 500mg Capsules",
                    "batch_number": "LOT-B8942-01",
                    "quantity_affected": "250 kg / 500 Unit Cartons"
                },
                confidence_scores={
                    "batch_number": 0.99,
                    "product_name": 0.95,
                    "severity": 0.92
                },
                validation_result={"missing_fields": [], "is_valid": True},
                classification="Potency Variance / Dissolution Delay",
                severity_recommendation="Critical",
                priority_recommendation="High",
                explanation="Critical severity assigned due to reported out-of-specification API dissolution rate (68.4% vs USP limit >= 80%), presenting potential bioavailability deficit under 21 CFR Part 211.198.",
                model_used="gemma2-9b-it"
            )
            db.add(extraction)

            # Seed Audit Log record
            audit = AuditLog(
                id=uuid.uuid4(),
                entity_type="complaint",
                entity_id=cmp1.id,
                action="AI_INTAKE_COMPLETED",
                performed_by=user_id,
                new_value={"note": "LangGraph multi-agent pipeline populated fields with 94% overall confidence."}
            )
            db.add(audit)
            db.commit()
            print("Seeded AI Extraction and 21 CFR Audit Log records successfully.")
        else:
            print("Demo complaints already seeded in MySQL.")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
