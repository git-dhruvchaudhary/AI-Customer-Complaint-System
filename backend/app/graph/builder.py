"""
LangGraph StateGraph Builder & Runner with robust fallback.
"""

import logging
from app.graph.state import ComplaintState
from app.graph.nodes import (
    document_reader_node,
    text_extractor_node,
    field_extractor_node,
    field_validator_node,
    complaint_classification_node,
    severity_recommendation_node,
    priority_recommendation_node,
    explanation_generation_node,
)

logger = logging.getLogger("ccms.graph")

try:
    from langgraph.graph import StateGraph, END
    HAS_LANGGRAPH = True
except ImportError:
    HAS_LANGGRAPH = False
    logger.warning("langgraph package not found in Python env. Using sequential node graph pipeline execution.")


def build_complaint_graph():
    if HAS_LANGGRAPH:
        workflow = StateGraph(ComplaintState)

        workflow.add_node("reader", document_reader_node)
        workflow.add_node("text_extractor", text_extractor_node)
        workflow.add_node("field_extractor", field_extractor_node)
        workflow.add_node("validator", field_validator_node)
        workflow.add_node("classifier", complaint_classification_node)
        workflow.add_node("severity", severity_recommendation_node)
        workflow.add_node("priority", priority_recommendation_node)
        workflow.add_node("explanation", explanation_generation_node)

        workflow.set_entry_point("reader")
        workflow.add_edge("reader", "text_extractor")
        workflow.add_edge("text_extractor", "field_extractor")
        workflow.add_edge("field_extractor", "validator")
        workflow.add_edge("validator", "classifier")
        workflow.add_edge("classifier", "severity")
        workflow.add_edge("severity", "priority")
        workflow.add_edge("priority", "explanation")
        workflow.add_edge("explanation", END)

        return workflow.compile()
    return None


compiled_graph = build_complaint_graph()


def run_complaint_analysis(raw_text: str, document_id: str = None) -> dict:
    """Executes the 8-node complaint workflow."""
    initial_state: ComplaintState = {
        "raw_document_text": raw_text,
        "file_path": None,
        "document_id": document_id,
        "extracted_fields": {},
        "confidence_scores": {},
        "missing_fields": [],
        "complaint_type": "Packaging Defect",
        "severity": "Major",
        "priority": "High",
        "reasoning": {},
        "model_used": "gemma2-9b-it",
        "final_output": {}
    }
    
    if compiled_graph:
        result = compiled_graph.invoke(initial_state)
        return result.get("final_output", {})
    else:
        # Sequential pipeline execution
        state = document_reader_node(initial_state)
        state = text_extractor_node(state)
        state = field_extractor_node(state)
        state = field_validator_node(state)
        state = complaint_classification_node(state)
        state = severity_recommendation_node(state)
        state = priority_recommendation_node(state)
        state = explanation_generation_node(state)
        return state.get("final_output", {})
