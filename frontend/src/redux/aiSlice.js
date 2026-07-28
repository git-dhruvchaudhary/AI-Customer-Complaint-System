import { createSlice } from '@reduxjs/toolkit';

const initialExtractedFields = {
  complaint_source: '',
  customer_name: '',
  product_name: '',
  product_strength_grade: '',
  batch_number: '',
  manufacturing_date: '',
  expiry_date: '',
  quantity_affected: '',
  complaint_type: '',
  complaint_date: '',
  detailed_description: '',
  initial_severity: '',
  priority: '',
};

const initialConfidenceScores = {
  complaint_source: 0.95,
  customer_name: 0.98,
  product_name: 0.92,
  product_strength_grade: 0.88,
  batch_number: 0.94,
  manufacturing_date: 0.91,
  expiry_date: 0.93,
  quantity_affected: 0.85,
  complaint_type: 0.96,
  complaint_date: 0.99,
  detailed_description: 0.97,
  initial_severity: 0.90,
  priority: 0.92,
};

const REQUIRED_FIELDS = [
  'customer_name',
  'product_name',
  'batch_number',
  'quantity_affected',
  'detailed_description',
];

const aiSlice = createSlice({
  name: 'ai',
  initialState: {
    extractedFields: initialExtractedFields,
    confidenceScores: initialConfidenceScores,
    overallConfidence: 0,
    severityReasoning: '',
    priorityReasoning: '',
    missingFields: REQUIRED_FIELDS,
    completenessScore: 0,
    duplicateComplaints: [],
    aiSummary: '',
    rootCauseSuggestion: '',
    capaRecommendation: '',
    suspiciousFlags: [],
    similarComplaints: [],
    isProcessing: false,
    aiModelUsed: 'Gemma 2 9B IT (Default)',
  },
  reducers: {
    setAIExtractionData: (state, action) => {
      state.extractedFields = { ...state.extractedFields, ...action.payload.fields };
      if (action.payload.confidenceScores) {
        state.confidenceScores = action.payload.confidenceScores;
      }
      if (action.payload.overallConfidence) {
        state.overallConfidence = action.payload.overallConfidence;
      }
      if (action.payload.severityReasoning) {
        state.severityReasoning = action.payload.severityReasoning;
      }
      if (action.payload.priorityReasoning) {
        state.priorityReasoning = action.payload.priorityReasoning;
      }
      if (action.payload.missingFields) {
        state.missingFields = action.payload.missingFields;
      }
      if (action.payload.completenessScore !== undefined) {
        state.completenessScore = action.payload.completenessScore;
      }
      if (action.payload.duplicateComplaints) {
        state.duplicateComplaints = action.payload.duplicateComplaints;
      }
      if (action.payload.aiSummary) {
        state.aiSummary = action.payload.aiSummary;
      }
      if (action.payload.rootCauseSuggestion) {
        state.rootCauseSuggestion = action.payload.rootCauseSuggestion;
      }
      if (action.payload.capaRecommendation) {
        state.capaRecommendation = action.payload.capaRecommendation;
      }
      if (action.payload.similarComplaints) {
        state.similarComplaints = action.payload.similarComplaints;
      }
    },
    updateAIModel: (state, action) => {
      state.aiModelUsed = action.payload;
    },
    resetAIData: (state) => {
      state.extractedFields = initialExtractedFields;
      state.confidenceScores = initialConfidenceScores;
      state.overallConfidence = 0;
      state.severityReasoning = '';
      state.priorityReasoning = '';
      state.missingFields = REQUIRED_FIELDS;
      state.completenessScore = 0;
      state.duplicateComplaints = [];
      state.aiSummary = '';
      state.rootCauseSuggestion = '';
      state.capaRecommendation = '';
      state.suspiciousFlags = [];
    },
  },
});

export const { setAIExtractionData, updateAIModel, resetAIData } = aiSlice.actions;
export default aiSlice.reducer;
