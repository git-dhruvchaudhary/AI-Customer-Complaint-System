"""
Integration-style tests for the complaint service layer, run against an
in-memory SQLite DB (see conftest.sqlite_session) instead of MySQL so they
run anywhere without a database server.
"""

from app.schemas.complaint import ComplaintCreate
from app.services.complaint_service import (
    create_complaint,
    get_complaints,
    get_complaint_by_id,
    update_complaint,
    delete_complaint,
)
from app.schemas.complaint import ComplaintUpdate


def _sample_complaint_data(**overrides):
    data = dict(
        complaint_source="Email",
        customer_name="Apollo Pharmacy",
        product_name="Amoxicillin Capsules",
        product_strength_grade="500mg",
        batch_number="AMX240602",
        manufacturing_date="March 2026",
        expiry_date="February 2028",
        quantity_affected="12 capsules",
        complaint_type="Packaging Defect",
        complaint_date="2026-07-20",
        detailed_description="Discolored capsules reported by pharmacy.",
        initial_severity="Major",
        priority="High",
        status="Pending Triage",
    )
    data.update(overrides)
    return ComplaintCreate(**data)


def test_create_and_fetch_complaint(sqlite_session):
    created = create_complaint(sqlite_session, _sample_complaint_data())

    assert created.id is not None
    assert created.complaint_number.startswith("CMP-2026-")
    assert created.customer_name == "Apollo Pharmacy"

    fetched = get_complaint_by_id(sqlite_session, str(created.id))
    assert fetched is not None
    assert fetched.batch_number == "AMX240602"


def test_list_complaints_returns_created_records(sqlite_session):
    create_complaint(sqlite_session, _sample_complaint_data(customer_name="Customer A"))
    create_complaint(sqlite_session, _sample_complaint_data(customer_name="Customer B"))

    results = get_complaints(sqlite_session)
    names = {c.customer_name for c in results}

    assert {"Customer A", "Customer B"}.issubset(names)


def test_update_complaint_changes_status(sqlite_session):
    created = create_complaint(sqlite_session, _sample_complaint_data())

    updated = update_complaint(sqlite_session, str(created.id), ComplaintUpdate(status="Under Investigation"))

    assert updated.status == "Under Investigation"
    # Fields not included in the update should be untouched
    assert updated.customer_name == "Apollo Pharmacy"


def test_delete_complaint_removes_record(sqlite_session):
    created = create_complaint(sqlite_session, _sample_complaint_data())
    complaint_id = str(created.id)  # capture before delete -- see note below

    deleted = delete_complaint(sqlite_session, complaint_id)
    assert deleted is True
    # Re-reading `created.id` here would trigger a SQLAlchemy attribute
    # refresh against a now-deleted row (expire_on_commit=True) and raise
    # ObjectDeletedError, so we reuse the id captured before the delete.
    assert get_complaint_by_id(sqlite_session, complaint_id) is None


def test_get_complaint_by_id_returns_none_for_bad_id(sqlite_session):
    assert get_complaint_by_id(sqlite_session, "not-a-uuid") is None
