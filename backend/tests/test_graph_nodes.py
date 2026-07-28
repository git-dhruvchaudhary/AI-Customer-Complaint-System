"""
Tests for the LangGraph node logic that doesn't require a live Groq key --
the regex-based field extraction fallback and the rule-based risk
assessment fallback. These are the paths that run whenever GROQ_API_KEY
is unset or the API call fails, so they need to hold up on their own.
"""

from app.graph.nodes import (
    _regex_fallback_extract,
    _rule_based_risk_assessment,
    field_validator_node,
)


def test_regex_fallback_extract_finds_labeled_fields():
    text = (
        "Customer Name: Apollo Pharmacy\n"
        "Product Name: Amoxicillin Capsules\n"
        "Batch Number: AMX240602\n"
        "Expiry Date: February 2028\n"
        "Quantity Affected: 12 capsules\n"
    )
    fields = _regex_fallback_extract(text)

    assert fields["customer_name"] == "Apollo Pharmacy"
    assert fields["product_name"] == "Amoxicillin Capsules"
    assert fields["batch_number"] == "AMX240602"
    assert fields["expiry_date"] == "February 2028"
    assert fields["quantity_affected"] == "12 capsules"
    # detailed_description always falls back to the raw text
    assert "Apollo Pharmacy" in fields["detailed_description"]


def test_regex_fallback_extract_handles_empty_text():
    fields = _regex_fallback_extract("")
    assert fields["detailed_description"] is None
    assert "customer_name" not in fields or fields.get("customer_name") is None


def test_rule_based_risk_assessment_contamination_is_critical():
    fields = {"detailed_description": "Foreign particle contamination observed in the vial."}
    result = _rule_based_risk_assessment(fields)

    assert result["complaint_type"] == "Contamination"
    assert result["severity"] == "Critical"
    assert result["priority"] == "High"
    assert "fallback" in result["classification_reasoning"].lower()


def test_rule_based_risk_assessment_labeling_is_major():
    fields = {"detailed_description": "Wrong label printed on the outer carton."}
    result = _rule_based_risk_assessment(fields)

    assert result["complaint_type"] == "Labeling Error"
    assert result["severity"] == "Major"
    assert result["priority"] == "High"


def test_rule_based_risk_assessment_default_is_packaging_defect():
    fields = {"detailed_description": "Customer reported an unrelated administrative query."}
    result = _rule_based_risk_assessment(fields)

    assert result["complaint_type"] == "Packaging Defect"
    assert result["severity"] == "Major"


def test_field_validator_flags_missing_required_fields():
    state = {"extracted_fields": {"customer_name": "Apollo", "product_name": None}}
    result = field_validator_node(state)

    assert result["confidence_scores"]["customer_name"] > 0
    assert result["confidence_scores"]["product_name"] == 0.0
    assert "product_name" in result["missing_fields"]
