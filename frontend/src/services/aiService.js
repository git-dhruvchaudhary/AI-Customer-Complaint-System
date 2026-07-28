import axios from 'axios';
import api from './api';

/**
 * Uploads a File to the backend (multipart/form-data) so it can be parsed
 * server-side (PDF text extraction), returning the document_id.
 */
const uploadDocument = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

/**
 * Converts the backend's /ai/extract response shape into the shape the
 * Redux `ai` slice expects.
 */
const mapExtractionResponse = (data) => {
  const confidenceValues = Object.values(data.confidence_scores || {}).filter((v) => v > 0);
  const overallConfidence = confidenceValues.length
    ? confidenceValues.reduce((sum, v) => sum + v, 0) / confidenceValues.length
    : 0;

  return {
    fields: data.extracted_fields || {},
    confidenceScores: data.confidence_scores || {},
    overallConfidence,
    severityReasoning: data.reasoning?.severity || '',
    priorityReasoning: data.reasoning?.priority || '',
    missingFields: data.missing_fields || [],
    completenessScore: data.completeness_score !== undefined ? data.completeness_score : 0,
    duplicateComplaints: data.duplicate_complaints || [],
    aiSummary: data.ai_summary || '',
    rootCauseSuggestion: data.root_cause_suggestion || '',
    capaRecommendation: data.capa_recommendation || '',
    similarComplaints: data.duplicate_complaints || [],
  };
};

/**
 * Re-runs root-cause + CAPA + duplicate check against an already-saved
 * complaint (e.g. after a QA reviewer edits fields on the review page).
 */
export const refreshComplaintInsights = async (complaintId) => {
  const response = await api.post(`/ai/insights/${complaintId}`);
  return {
    rootCauseSuggestion: response.data.root_cause_suggestion || '',
    capaRecommendation: response.data.capa_recommendation || '',
    duplicateComplaints: response.data.duplicate_complaints || [],
  };
};

/**
 * Accepts either a File (drag-drop / file picker) or a pasted text string.
 * Files are uploaded first (so the backend can extract PDF text),
 * then both paths call /ai/extract the same way.
 */
export const extractDocumentData = async (fileOrText) => {
  try {
    let response;
    let sourceTextPreview;
    if (typeof fileOrText === 'string') {
      sourceTextPreview = fileOrText;
      response = await api.post('/ai/extract', { raw_text: fileOrText });
    } else {
      const uploadResult = await uploadDocument(fileOrText);
      sourceTextPreview = uploadResult.extracted_text_preview || '';
      response = await api.post('/ai/extract', { document_id: uploadResult.document_id });
    }
    return { ...mapExtractionResponse(response.data), sourceTextPreview };
  } catch (err) {
    console.error('AI Document extraction error:', err);
    throw err;
  }
};

export const sendQAChatMessage = async (message, currentForm = {}) => {
  try {
    const response = await api.post('/ai/chat', { message, current_form: currentForm });
    return response.data;
  } catch (err) {
    console.warn('Backend API endpoint /ai/chat unreachable, using AI Assistant fallback response:', err);
    await new Promise((resolve) => setTimeout(resolve, 600));

    const patterns = [
      { field: 'product_strength_grade', label: 'Product Strength/Grade', regex: /(?:product\s+strength|strength|grade|product\s+grade)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'expiry_date', label: 'Expiry Date', regex: /(?:expiry\s+date|expiry|exp\s+date)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'manufacturing_date', label: 'Manufacturing Date', regex: /(?:manufacturing\s+date|mfg\s+date|mfg)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'batch_number', label: 'Batch Number', regex: /(?:batch\s+number|batch|lot\s+number|lot)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+([A-Za-z0-9\-]+)/i },
      { field: 'quantity_affected', label: 'Quantity Affected', regex: /(?:quantity\s+affected|affected\s+quantity|quantity|qty)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'customer_name', label: 'Customer Name', regex: /(?:customer\s+name|customer|client)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'product_name', label: 'Product Name', regex: /(?:product\s+name|product)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'complaint_type', label: 'Complaint Type', regex: /(?:complaint\s+type|type\s+of\s+complaint|defect\s+type)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'complaint_source', label: 'Complaint Source', regex: /(?:complaint\s+source|source)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'complaint_date', label: 'Complaint Date', regex: /(?:complaint\s+date)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'detailed_description', label: 'Detailed Description', regex: /(?:detailed\s+description|description|defect\s+description)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(.+)/i },
      { field: 'initial_severity', label: 'Initial Severity', regex: /(?:initial\s+severity|severity|risk\s+level)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(Critical|Major|Minor)/i },
      { field: 'priority', label: 'Priority', regex: /(?:priority)(?:\s+should\s+be|\s+to|\s+is|\s+change\s+to|=)\s+(High|Medium|Low)/i },
    ];

    for (const p of patterns) {
      const match = message.match(p.regex);
      if (match) {
        const val = match[1].trim();
        updated_fields = { [p.field]: val };
        reply = `I have updated ${p.label} to '${val}'.`;
        break;
      }
    }

    if (!reply) {
      reply = `AI Assistant recorded your input: "${message}". You can instruct me to set any field (e.g. 'product strength is A+' or 'expiry date is 19-02-2026').`;
    }

    return { reply, updated_fields };
  }
};
