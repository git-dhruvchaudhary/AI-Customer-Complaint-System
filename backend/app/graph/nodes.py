"""
LangGraph Individual Workflow Nodes.
"""

import json
import re
import logging
from app.graph.state import ComplaintState
from app.utils.config import settings

logger = logging.getLogger("ccms.graph")

FIELD_KEYS = [
    "complaint_source", "customer_name", "product_name", "product_strength_grade",
    "batch_number", "manufacturing_date", "expiry_date", "quantity_affected",
    "complaint_date", "detailed_description",
]

EXTRACTION_PROMPT = """You are a pharmaceutical QA data-entry assistant. Read the customer \
complaint text below and extract these fields as strict JSON (no markdown, no commentary):

{{
  "complaint_source": "how the complaint arrived, e.g. Email, Hospital QA, Distributor Portal, Phone, or null if unknown",
  "customer_name": "the reporting customer/company name, or null",
  "product_name": "the product name, or null",
  "product_strength_grade": "strength or grade, e.g. 500mg, IP/BP, or null",
  "batch_number": "batch or lot number, or null",
  "manufacturing_date": "manufacturing date as written in the text, or null",
  "expiry_date": "expiry date as written in the text, or null",
  "quantity_affected": "affected quantity as written, e.g. '48 capsules', or null",
  "complaint_date": "date the complaint was made/reported, or null",
  "detailed_description": "a 1-3 sentence neutral QA summary of the defect/issue described"
}}

Use null (not empty string, not a guess) for anything not present in the text. Do not invent data.

COMPLAINT TEXT:
\"\"\"
{text}
\"\"\"

Return ONLY the JSON object."""


def _regex_fallback_extract(text: str) -> dict:
    """Lightweight pattern-based extraction used when the Groq API is
    unreachable (no network / bad key / rate limited). Keeps the pipeline
    functional instead of hard-failing or silently returning fake data."""
    patterns = {
        "customer_name": r"(?:Customer(?: Name)?|Reported by|Origin)\s*[:\-]\s*(.+)",
        "product_name": r"Product(?: Name)?\s*[:\-]\s*(.+)",
        "product_strength_grade": r"(?:Grade|Strength)(?:/Grade)?\s*[:\-]\s*(.+)",
        "batch_number": r"(?:Batch(?:/Lot)?(?: Number| No\.?)?|Lot)\s*[:\-]\s*([A-Za-z0-9\-]+)",
        "manufacturing_date": r"Manufactur(?:ing|ed)(?: Date)?\s*[:\-]\s*(.+)",
        "expiry_date": r"Exp(?:iry|iration)(?: Date)?\s*[:\-]\s*(.+)",
        "quantity_affected": r"Quantity(?: Affected)?\s*[:\-]\s*(.+)",
        "complaint_date": r"(?:Complaint )?Date\s*[:\-]\s*(.+)",
    }
    fields = {}
    for key, pattern in patterns.items():
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            fields[key] = match.group(1).strip().splitlines()[0].strip()
    fields["detailed_description"] = text.strip()[:800] if text.strip() else None
    return fields


def _llm_extract(text: str) -> dict:
    """Calls the Groq LLM to extract structured fields from free text.
    Falls back to regex extraction if the call fails for any reason
    (missing/invalid API key, no network, rate limit, bad JSON, etc.)."""
    try:
        from langchain_groq import ChatGroq

        llm = ChatGroq(
            model=settings.DEFAULT_AI_MODEL,
            api_key=settings.GROQ_API_KEY,
            temperature=0,
        )
        response = llm.invoke(EXTRACTION_PROMPT.format(text=text[:6000]))
        raw = response.content.strip()

        # Strip markdown code fences if the model added them anyway.
        raw = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()

        parsed = json.loads(raw)
        return {k: parsed.get(k) for k in FIELD_KEYS}
    except Exception as e:
        logger.warning(f"Groq extraction failed, using regex fallback: {e}")
        return _regex_fallback_extract(text)


RISK_ASSESSMENT_PROMPT = """You are a pharmaceutical QA risk-assessment assistant reviewing a \
customer complaint for a GxP-regulated manufacturer of APIs and finished dose forms (FDF).

Given the extracted complaint fields below, decide:
1. complaint_type: one of "Dissolution Failure", "Contamination", "Packaging Defect", \
"Labeling Error", "Adverse Event", "Other"
2. severity: one of "Critical", "Major", "Minor" -- consistent with how pharma QMS platforms \
(e.g. TrackWise, Veeva Vault QMS) classify product-quality defects: patient-safety or \
efficacy-impacting issues (contamination, dissolution/assay/potency failure, adverse events) \
are Critical; packaging or labeling defects that don't directly affect the drug itself are \
typically Major; cosmetic/administrative issues are Minor.
3. priority: one of "High", "Medium", "Low" -- how urgently QA should investigate.
4. A short (1-2 sentence) rationale for EACH of the three decisions above, written the way a \
QA reviewer would justify it in an investigation record (plain language, not a template).

EXTRACTED COMPLAINT FIELDS (JSON):
{fields_json}

Return ONLY strict JSON, no markdown, no commentary, in this exact shape:
{{
  "complaint_type": "...",
  "severity": "...",
  "priority": "...",
  "classification_reasoning": "...",
  "severity_reasoning": "...",
  "priority_reasoning": "..."
}}"""


def _rule_based_risk_assessment(fields: dict) -> dict:
    """Deterministic fallback used when the Groq call fails (no key, no
    network, rate-limited, bad JSON). Keeps the pipeline functional and
    demo-able offline, but is intentionally simple compared to the LLM
    path -- it exists as a safety net, not as the primary decision-maker."""
    desc = str(fields.get("detailed_description", "")).lower()

    if "dissolution" in desc or "assay" in desc or "potency" in desc:
        c_type = "Dissolution Failure"
    elif "seal" in desc or "bottle" in desc or "cap" in desc or "pack" in desc or "blister" in desc:
        c_type = "Packaging Defect"
    elif "label" in desc or "print" in desc:
        c_type = "Labeling Error"
    elif "particle" in desc or "color" in desc or "discolor" in desc or "foreign" in desc or "contamina" in desc:
        c_type = "Contamination"
    else:
        c_type = "Packaging Defect"

    if c_type in ("Dissolution Failure", "Contamination", "Adverse Event"):
        sev = "Critical"
    elif c_type in ("Packaging Defect", "Labeling Error"):
        sev = "Major"
    else:
        sev = "Minor"

    prio = "High" if sev in ("Critical", "Major") else "Medium"

    return {
        "complaint_type": c_type,
        "severity": sev,
        "priority": prio,
        "classification_reasoning": (
            f"[Rule-based fallback -- LLM unavailable] Categorized as '{c_type}' based on "
            "keyword matches in the defect description."
        ),
        "severity_reasoning": (
            f"[Rule-based fallback -- LLM unavailable] '{sev}' severity assigned per the "
            "standard defect-category mapping (patient-safety/efficacy-impacting issues are "
            "Critical, packaging/labeling issues are Major)."
        ),
        "priority_reasoning": (
            f"[Rule-based fallback -- LLM unavailable] '{prio}' priority assigned from the "
            "severity level to ensure timely QA review."
        ),
    }


def _llm_risk_assessment(fields: dict) -> dict:
    """Single combined Groq call that produces complaint_type, severity,
    priority, and a written rationale for each -- i.e. the actual AI
    reasoning step, not a template string. Falls back to
    `_rule_based_risk_assessment` on any failure so the pipeline never
    hard-fails."""
    try:
        from langchain_groq import ChatGroq

        if not settings.GROQ_API_KEY:
            raise RuntimeError("GROQ_API_KEY not configured")

        llm = ChatGroq(
            model=settings.DEFAULT_AI_MODEL,
            api_key=settings.GROQ_API_KEY,
            temperature=0,
        )
        safe_fields = {k: v for k, v in fields.items() if k != "detailed_description"}
        safe_fields["detailed_description"] = str(fields.get("detailed_description", ""))[:1500]

        prompt = RISK_ASSESSMENT_PROMPT.format(fields_json=json.dumps(safe_fields, default=str))
        raw = llm.invoke(prompt).content.strip()
        raw = re.sub(r"^```(?:json)?|```$", "", raw, flags=re.MULTILINE).strip()
        parsed = json.loads(raw)

        required = {"complaint_type", "severity", "priority",
                    "classification_reasoning", "severity_reasoning", "priority_reasoning"}
        if not required.issubset(parsed.keys()):
            raise ValueError(f"LLM response missing keys: {required - parsed.keys()}")
        if parsed["severity"] not in ("Critical", "Major", "Minor"):
            raise ValueError(f"Unexpected severity value: {parsed['severity']}")
        if parsed["priority"] not in ("High", "Medium", "Low"):
            raise ValueError(f"Unexpected priority value: {parsed['priority']}")

        return parsed
    except Exception as e:
        logger.warning(f"Groq risk assessment failed, using rule-based fallback: {e}")
        return _rule_based_risk_assessment(fields)


def document_reader_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 1: Reading document text...")
    if not state.get("raw_document_text"):
        state["raw_document_text"] = "No text provided in complaint payload."
    return state


def text_extractor_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 2: Extracting raw text content...")
    return state


def field_extractor_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 3: Extracting structured fields via Groq LLM...")
    text = state.get("raw_document_text", "")

    # If the raw text is itself a JSON payload (e.g. paste of structured data),
    # use it directly instead of calling the LLM.
    if text.strip().startswith("{") and text.strip().endswith("}"):
        try:
            parsed = json.loads(text)
            state["extracted_fields"] = {k: parsed.get(k) for k in FIELD_KEYS}
            return state
        except Exception:
            pass

    state["extracted_fields"] = _llm_extract(text)
    return state


def field_validator_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 4: Validating fields and scoring confidence...")
    fields = state.get("extracted_fields", {})
    confidence = {}
    missing = []

    for key in FIELD_KEYS:
        val = fields.get(key)
        if not val:
            confidence[key] = 0.0
            missing.append(key)
        else:
            confidence[key] = 0.95 if len(str(val)) > 3 else 0.75

    state["confidence_scores"] = confidence
    state["missing_fields"] = missing
    return state


def complaint_classification_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 5: Classifying complaint category via Groq LLM...")
    fields = state.get("extracted_fields", {})

    # One combined LLM call produces type + severity + priority + rationale.
    # Cached on state so the severity/priority nodes below don't re-call it.
    assessment = _llm_risk_assessment(fields)
    state["ai_risk_assessment"] = assessment
    state["complaint_type"] = assessment["complaint_type"]
    return state


def severity_recommendation_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 6: Determining regulatory severity...")
    assessment = state.get("ai_risk_assessment")
    if assessment:
        state["severity"] = assessment["severity"]
    else:
        # Should only happen if node 5 was skipped entirely; recompute via
        # the same fallback path as a safety net.
        fallback = _rule_based_risk_assessment(state.get("extracted_fields", {}))
        state["ai_risk_assessment"] = fallback
        state["severity"] = fallback["severity"]
    return state


def priority_recommendation_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 7: Calculating investigation priority...")
    assessment = state.get("ai_risk_assessment")
    state["priority"] = assessment["priority"] if assessment else "Medium"
    return state


def explanation_generation_node(state: ComplaintState) -> ComplaintState:
    logger.info("LangGraph Node 8: Assembling GxP explainability reasoning...")
    assessment = state.get("ai_risk_assessment") or {}
    c_type = state.get("complaint_type", "Packaging Defect")
    sev = state.get("severity", "Major")
    prio = state.get("priority", "High")

    state["reasoning"] = {
        "classification": assessment.get(
            "classification_reasoning",
            f"Categorized as '{c_type}' based on product quality defect description.",
        ),
        "severity": assessment.get(
            "severity_reasoning",
            f"Recommended '{sev}' severity based on standard defect classification.",
        ),
        "priority": assessment.get(
            "priority_reasoning",
            f"Assigned '{prio}' priority to ensure timely QA review.",
        ),
    }

    # Fold the AI-recommended type/severity/priority into the same field set
    # the form uses, so the frontend doesn't need special-case field names.
    fields = state.get("extracted_fields", {})
    fields["complaint_type"] = c_type
    fields["initial_severity"] = sev
    fields["priority"] = prio
    state["extracted_fields"] = fields

    state["model_used"] = settings.DEFAULT_AI_MODEL
    state["final_output"] = {
        "extracted_fields": fields,
        "confidence_scores": state.get("confidence_scores"),
        "missing_fields": state.get("missing_fields"),
        "complaint_type": c_type,
        "severity": sev,
        "priority": prio,
        "reasoning": state.get("reasoning"),
        "model_used": settings.DEFAULT_AI_MODEL,
    }
    return state
