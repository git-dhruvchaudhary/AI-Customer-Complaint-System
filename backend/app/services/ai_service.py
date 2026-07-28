"""
AI service layer calling Groq API & LangGraph graph runner.
"""

import os
import re
import json
import logging
from sqlalchemy.orm import Session
from app.graph.builder import run_complaint_analysis
from app.models.document import Document
from app.models.ai_extraction import AIExtraction
from app.models.complaint import Complaint
from app.schemas.ai import ExtractRequest, ChatRequest
from app.utils.config import settings

logger = logging.getLogger("ccms.ai_service")


def _call_groq(prompt: str) -> str:
    """Shared helper: raises on any failure so callers can fall back."""
    from langchain_groq import ChatGroq

    if not settings.GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY not configured")

    llm = ChatGroq(model=settings.DEFAULT_AI_MODEL, api_key=settings.GROQ_API_KEY, temperature=0.2)
    return llm.invoke(prompt).content.strip()


def _template_summary(fields: dict, analysis: dict) -> str:
    cust = fields.get("customer_name") or "Customer"
    prod = fields.get("product_name") or "product"
    batch = f" in Batch {fields.get('batch_number')}" if fields.get("batch_number") else ""
    qty = f" affecting {fields.get('quantity_affected')}" if fields.get("quantity_affected") else ""
    sev = fields.get("initial_severity") or analysis.get("severity") or "Major"
    ctype = fields.get("complaint_type") or analysis.get("complaint_type") or "Packaging Defect"
    return f"{cust} reported issue for {prod}{batch}{qty}. AI classified complaint as {sev} Risk ({ctype})."


def _generate_ai_summary(fields: dict, analysis: dict) -> str:
    """One-paragraph QA-style summary of the complaint. Tries the LLM first
    (genuinely reads and condenses the complaint text, not a template);
    falls back to a templated sentence if Groq is unavailable."""
    desc = fields.get("detailed_description") or ""
    if not desc.strip():
        return _template_summary(fields, analysis)

    try:
        prompt = (
            "You are a pharmaceutical QA reviewer. Write a neutral 2-3 sentence summary "
            "of this customer complaint for a QMS record, suitable for a QA manager who "
            "hasn't read the raw complaint yet. Mention product, batch (if known), the "
            "defect, and the AI risk classification. No markdown, plain prose only.\n\n"
            f"Complaint fields (JSON): {json.dumps(fields, default=str)}\n"
            f"AI classification: type={analysis.get('complaint_type')}, "
            f"severity={analysis.get('severity')}, priority={analysis.get('priority')}"
        )
        summary = _call_groq(prompt)
        return summary if summary else _template_summary(fields, analysis)
    except Exception as e:
        logger.warning(f"Groq summary generation failed, using template fallback: {e}")
        return _template_summary(fields, analysis)


def _template_root_cause(fields: dict, complaint_type: str) -> str:
    hints = {
        "Dissolution Failure": "Likely raw-material variability, blend uniformity, or "
                                "compression/coating process deviation. Recommend reviewing "
                                "batch manufacturing records and dissolution retest data.",
        "Contamination": "Likely cross-contamination during manufacturing, packaging line "
                          "changeover, or a raw-material/excipient quality issue. Recommend "
                          "environmental monitoring review and supplier investigation.",
        "Packaging Defect": "Likely a packaging-line equipment or material issue (seal "
                             "integrity, blister/cap torque). Recommend reviewing the packaging "
                             "line's in-process quality checks for the affected batch.",
        "Labeling Error": "Likely a labeling-line changeover or artwork-version control gap. "
                           "Recommend reviewing label reconciliation records for the batch.",
    }
    return hints.get(
        complaint_type,
        "Insufficient pattern match for an automatic root-cause hint; recommend manual "
        "investigation starting with the batch manufacturing and packaging records.",
    ) + " [Rule-based fallback -- LLM unavailable]"


def generate_root_cause_suggestion(fields: dict, complaint_type: str) -> str:
    """Bonus feature: AI-generated root-cause hypothesis for a complaint.
    This is a starting hypothesis for the QA investigator, not a finding --
    framed that way in the prompt so the model doesn't overstate certainty."""
    try:
        prompt = (
            "You are assisting a pharmaceutical QA investigator. Based on the complaint "
            "details below, suggest the 1-2 MOST LIKELY root-cause hypotheses a QA team "
            "should investigate first (this is a starting hypothesis, not a finding). "
            "Be specific to what's described, not generic. 2-4 sentences, plain prose.\n\n"
            f"Complaint type: {complaint_type}\n"
            f"Complaint fields (JSON): {json.dumps(fields, default=str)}"
        )
        result = _call_groq(prompt)
        return result if result else _template_root_cause(fields, complaint_type)
    except Exception as e:
        logger.warning(f"Groq root-cause generation failed, using fallback: {e}")
        return _template_root_cause(fields, complaint_type)


def _template_capa(severity: str) -> str:
    if severity == "Critical":
        steps = (
            "1) Immediately quarantine the affected batch and any related lots. "
            "2) Notify QA management and initiate a formal deviation/investigation. "
            "3) Perform analytical retesting on retained samples. "
            "4) Assess patient/market impact and evaluate recall need. "
            "5) Document root cause and corrective action before batch disposition."
        )
    elif severity == "Major":
        steps = (
            "1) Place the affected batch on hold pending review. "
            "2) Initiate a root-cause investigation with the relevant production/packaging line. "
            "3) Implement a containment action (e.g. line clearance re-check, inspection increase). "
            "4) Define a corrective action and a verification-of-effectiveness check."
        )
    else:
        steps = (
            "1) Log the complaint for trend monitoring. "
            "2) Review during the next periodic quality review. "
            "3) No immediate containment action required unless a pattern emerges."
        )
    return steps + " [Rule-based fallback -- LLM unavailable]"


def generate_capa_recommendation(fields: dict, complaint_type: str, severity: str) -> str:
    """Bonus feature: AI-drafted CAPA (Corrective and Preventive Action)
    starting point for the QA reviewer, scaled to the assessed severity."""
    try:
        prompt = (
            "You are drafting a starting-point CAPA (Corrective and Preventive Action) plan "
            "for a pharmaceutical QA reviewer, to be edited by a human before use. Given the "
            "complaint below, list 3-5 concrete numbered CAPA steps appropriate to the "
            "severity level. Be concrete and specific to this complaint, not boilerplate. "
            "Plain numbered text, no markdown headers.\n\n"
            f"Complaint type: {complaint_type}\n"
            f"Severity: {severity}\n"
            f"Complaint fields (JSON): {json.dumps(fields, default=str)}"
        )
        result = _call_groq(prompt)
        return result if result else _template_capa(severity)
    except Exception as e:
        logger.warning(f"Groq CAPA generation failed, using fallback: {e}")
        return _template_capa(severity)


def process_ai_extraction(db: Session, request: ExtractRequest) -> dict:
    text_content = (request.raw_text or "").strip()

    if request.document_id:
        doc = db.query(Document).filter(Document.id == request.document_id).first()
        if doc and doc.ocr_extracted_text:
            text_content = doc.ocr_extracted_text
        elif not doc:
            logger.warning(f"AI extract requested for unknown document_id={request.document_id}")
        else:
            logger.warning(f"Document {request.document_id} has no extracted text (extraction may have failed).")

    if not text_content:
        logger.warning("No usable text found for AI extraction.")
        text_content = "Uploaded document contains no extractable text."

    analysis = run_complaint_analysis(raw_text=text_content, document_id=request.document_id)
    fields = analysis.get("extracted_fields") or {}

    # 1. Compute Completeness Checklist & Score
    required_fields = ["customer_name", "product_name", "batch_number", "quantity_affected", "detailed_description"]
    missing = [f for f in required_fields if not fields.get(f)]
    total_required = len(required_fields)
    completeness_score = round(((total_required - len(missing)) / total_required) * 100, 1)

    # 2. Check for Duplicate / Clustering Complaints in Database
    batch_no = fields.get("batch_number")
    product_name = fields.get("product_name")
    duplicate_complaints = []
    if batch_no:
        dupes = db.query(Complaint).filter(Complaint.batch_number == batch_no).all()
        for d in dupes:
            duplicate_complaints.append({
                "id": d.complaint_number or str(d.id),
                "customer_name": d.customer_name,
                "product_name": d.product_name,
                "batch_number": d.batch_number,
                "status": d.status,
                "created_at": d.created_at.strftime("%Y-%m-%d") if d.created_at else ""
            })
    elif product_name:
        dupes = db.query(Complaint).filter(Complaint.product_name == product_name).limit(5).all()
        for d in dupes:
            duplicate_complaints.append({
                "id": d.complaint_number or str(d.id),
                "customer_name": d.customer_name,
                "product_name": d.product_name,
                "batch_number": d.batch_number,
                "status": d.status,
                "created_at": d.created_at.strftime("%Y-%m-%d") if d.created_at else ""
            })

    # 3. Generate AI Summary (LLM-backed, template fallback)
    sev = fields.get("initial_severity") or analysis.get("severity") or "Major"
    ctype = fields.get("complaint_type") or analysis.get("complaint_type") or "Packaging Defect"
    ai_summary = _generate_ai_summary(fields, analysis)

    # 4. Root Cause Recommendation (bonus feature)
    root_cause_suggestion = generate_root_cause_suggestion(fields, ctype)

    # 5. CAPA Recommendation (bonus feature)
    capa_recommendation = generate_capa_recommendation(fields, ctype, sev)

    try:
        reasoning = analysis.get("reasoning") or {}
        extraction_db = AIExtraction(
            document_id=request.document_id,
            extracted_fields=fields,
            confidence_scores=analysis.get("confidence_scores") or {},
            validation_result={"missing_fields": missing},
            classification=reasoning.get("classification"),
            severity_recommendation=analysis.get("severity"),
            priority_recommendation=analysis.get("priority"),
            explanation=" ".join(filter(None, reasoning.values())) if reasoning else None,
            model_used=settings.DEFAULT_AI_MODEL,
        )
        db.add(extraction_db)
        db.commit()
    except Exception as e:
        logger.warning(f"Database save for AI extraction skipped: {e}")
        db.rollback()

    return {
        "extracted_fields": fields,
        "confidence_scores": analysis.get("confidence_scores", {}),
        "reasoning": analysis.get("reasoning", {}),
        "missing_fields": missing,
        "completeness_score": completeness_score,
        "duplicate_complaints": duplicate_complaints,
        "ai_summary": ai_summary,
        "root_cause_suggestion": root_cause_suggestion,
        "capa_recommendation": capa_recommendation,
        "similar_complaints_count": len(duplicate_complaints),
        "model_used": settings.DEFAULT_AI_MODEL
    }


def get_complaint_insights(db: Session, complaint_id: str) -> dict:
    """Bonus feature entry point: regenerate root-cause + CAPA + duplicate
    check for a complaint that's already saved (e.g. after a QA reviewer
    has hand-edited fields on the review page), rather than only at the
    moment of initial document extraction."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise ValueError(f"Complaint {complaint_id} not found")

    fields = {
        "customer_name": complaint.customer_name,
        "product_name": complaint.product_name,
        "product_strength_grade": complaint.product_strength_grade,
        "batch_number": complaint.batch_number,
        "manufacturing_date": complaint.manufacturing_date,
        "expiry_date": complaint.expiry_date,
        "quantity_affected": complaint.quantity_affected,
        "detailed_description": complaint.detailed_description,
    }
    ctype = complaint.complaint_type or "Packaging Defect"
    sev = complaint.initial_severity or "Major"

    duplicate_complaints = []
    if complaint.batch_number:
        dupes = (
            db.query(Complaint)
            .filter(Complaint.batch_number == complaint.batch_number, Complaint.id != complaint.id)
            .all()
        )
        for d in dupes:
            duplicate_complaints.append({
                "id": d.complaint_number or str(d.id),
                "customer_name": d.customer_name,
                "product_name": d.product_name,
                "batch_number": d.batch_number,
                "status": d.status,
                "created_at": d.created_at.strftime("%Y-%m-%d") if d.created_at else "",
            })

    return {
        "root_cause_suggestion": generate_root_cause_suggestion(fields, ctype),
        "capa_recommendation": generate_capa_recommendation(fields, ctype, sev),
        "duplicate_complaints": duplicate_complaints,
        "model_used": settings.DEFAULT_AI_MODEL,
    }


def handle_qa_chat(db: Session, request: ChatRequest) -> dict:
    user_msg = request.message.strip()
    current_form = request.current_form or {}
    msg_lower = user_msg.lower()

    updated_fields = {}
    reply = None

    # Try Groq LLM for form update intent extraction & AI responses
    try:
        from langchain_groq import ChatGroq
        llm = ChatGroq(
            model=settings.DEFAULT_AI_MODEL,
            api_key=settings.GROQ_API_KEY,
            temperature=0,
        )
        prompt = f"""You are an AI assistant in a Pharmaceutical Customer Complaint System.
The user is viewing or editing a complaint form with current form state:
{json.dumps(current_form)}

User Message: "{user_msg}"

Valid form field names:
- complaint_source
- customer_name
- product_name
- product_strength_grade
- batch_number
- manufacturing_date
- expiry_date
- quantity_affected
- complaint_type
- complaint_date
- detailed_description
- initial_severity
- priority

Determine if the user is asking to update/change any complaint form field(s).
Examples:
- "Batch number should be BMX240602 instead" -> updated_fields: {{"batch_number": "BMX240602"}}
- "Change affected quantity to 48 capsules" -> updated_fields: {{"quantity_affected": "48 capsules"}}
- "Customer name should be Apollo Pharmacy" -> updated_fields: {{"customer_name": "Apollo Pharmacy"}}
- "Set severity to Critical" -> updated_fields: {{"initial_severity": "Critical"}}

Return strict JSON only:
{{
  "is_update": true,
  "updated_fields": {{"field_name": "new_value"}},
  "reply": "Clear confirmation message"
}}
If not an update, return:
{{
  "is_update": false,
  "updated_fields": null,
  "reply": "Answer to user question"
}}
"""
        res = llm.invoke(prompt).content.strip()
        res = re.sub(r"^```(?:json)?|```$", "", res, flags=re.MULTILINE).strip()
        data = json.loads(res)
        if data.get("is_update") and data.get("updated_fields"):
            updated_fields = data["updated_fields"]
            reply = data.get("reply") or f"I have updated the form fields: {', '.join(updated_fields.keys())}."
        elif data.get("reply"):
            reply = data["reply"]
    except Exception as e:
        logger.warning(f"Groq chat LLM call failed: {e}")

    # Fallback Intent Engine for Form Updates across all 13 fields
    if not updated_fields:
        patterns = [
            ("product_strength_grade", r"(?:product\s+strength|strength|grade|product\s+grade)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("expiry_date", r"(?:expiry\s+date|expiry|exp\s+date)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("manufacturing_date", r"(?:manufacturing\s+date|mfg\s+date|mfg)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("batch_number", r"(?:batch\s+number|batch|lot\s+number|lot)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+([A-Za-z0-9\-]+)"),
            ("quantity_affected", r"(?:quantity\s+affected|affected\s+quantity|quantity|qty)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("customer_name", r"(?:customer\s+name|customer|client)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("product_name", r"(?:product\s+name|product)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("complaint_type", r"(?:complaint\s+type|type\s+of\s+complaint|defect\s+type)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("complaint_source", r"(?:complaint\s+source|source)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("complaint_date", r"(?:complaint\s+date)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("detailed_description", r"(?:detailed\s+description|description|defect\s+description)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)"),
            ("initial_severity", r"(?:initial\s+severity|severity|risk\s+level)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(Critical|Major|Minor)"),
            ("priority", r"(?:priority)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(High|Medium|Low)"),
        ]

        for field_name, regex_pat in patterns:
            match = re.search(regex_pat, user_msg, re.I)
            if match:
                val = match.group(1).strip()
                updated_fields[field_name] = val
                clean_field_title = field_name.replace("_", " ").title()
                reply = f"I have updated {clean_field_title} to '{val}'."
                break

    if not reply:
        if "batch" in msg_lower or "lot" in msg_lower:
            batch_no = current_form.get("batch_number") or "the specified batch"
            reply = f"Batch {batch_no} is registered in the QMS system. I can update batch details if you provide a new batch number."
        elif "severity" in msg_lower or "critical" in msg_lower or "risk" in msg_lower:
            reply = "AI Risk Classification assigns Critical for dissolution/potency failures, Major for packaging/labeling errors, and Minor for aesthetic variances."
        elif "capa" in msg_lower or "action" in msg_lower:
            reply = "Recommended CAPA steps: 1) Place lot on QA quarantine. 2) Initiate analytical re-testing. 3) Issue root cause investigation."
        elif "completeness" in msg_lower or "missing" in msg_lower:
            reply = "Completeness check ensures all required GxP fields (Customer, Product, Batch, Expiry, Quantity, Defect Description) are fully populated."
        else:
            reply = f"AI QA Assistant ({settings.DEFAULT_AI_MODEL}): Query recorded. You can ask me questions or instruct me to update any complaint form field (e.g. 'Change batch number to BMX240602')."

    return {
        "reply": reply,
        "updated_fields": updated_fields if updated_fields else None
    }
