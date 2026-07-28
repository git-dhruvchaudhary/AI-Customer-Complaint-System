"""
Tests for the ai_service rule-based fallbacks (summary / root cause / CAPA)
that run when GROQ_API_KEY isn't configured. These are pure functions with
no DB or network dependency.
"""

from app.services.ai_service import (
    _template_summary,
    _template_root_cause,
    _template_capa,
    generate_root_cause_suggestion,
    generate_capa_recommendation,
)


def test_template_summary_includes_key_fields():
    fields = {
        "customer_name": "Apollo Pharmacy",
        "product_name": "Amoxicillin Capsules",
        "batch_number": "AMX240602",
        "quantity_affected": "12 capsules",
        "initial_severity": "Major",
        "complaint_type": "Packaging Defect",
    }
    summary = _template_summary(fields, analysis={})

    assert "Apollo Pharmacy" in summary
    assert "Amoxicillin Capsules" in summary
    assert "AMX240602" in summary
    assert "Major" in summary


def test_template_root_cause_maps_known_complaint_types():
    result = _template_root_cause({}, "Contamination")
    assert "contamination" in result.lower() or "cross-contamination" in result.lower()
    assert "fallback" in result.lower()


def test_template_root_cause_default_for_unknown_type():
    result = _template_root_cause({}, "Something Unusual")
    assert "manual investigation" in result.lower()


def test_template_capa_scales_with_severity():
    critical = _template_capa("Critical")
    minor = _template_capa("Minor")

    assert "quarantine" in critical.lower()
    assert "recall" in critical.lower()
    assert "trend monitoring" in minor.lower()
    # Critical CAPA should be more involved than a minor one
    assert len(critical) > len(minor)


def test_generate_root_cause_suggestion_falls_back_without_groq_key(monkeypatch):
    # No GROQ_API_KEY configured in this test environment -> must fall back
    # to the template, not raise.
    result = generate_root_cause_suggestion({"detailed_description": "test"}, "Packaging Defect")
    assert isinstance(result, str)
    assert len(result) > 0


def test_generate_capa_recommendation_falls_back_without_groq_key():
    result = generate_capa_recommendation({}, "Contamination", "Critical")
    assert isinstance(result, str)
    assert "quarantine" in result.lower()
