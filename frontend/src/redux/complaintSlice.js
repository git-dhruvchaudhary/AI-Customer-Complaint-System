import { createSlice } from '@reduxjs/toolkit';

const emptyFormValues = {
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

const complaintSlice = createSlice({
  name: 'complaint',
  initialState: {
    formValues: emptyFormValues,
    humanOverrides: {},
    // Real records fetched from / saved to the backend -- no longer seeded
    // with fake local-only demo rows. See fetchComplaintsThunk / ComplaintList.
    complaints: [],
    complaintsLoaded: false,
    selectedComplaintId: null,
    filterSeverity: 'ALL',
    filterStatus: 'ALL',
    searchQuery: '',
    loading: false,
    saveSuccess: false,
    saveError: null,
  },
  reducers: {
    updateFormField: (state, action) => {
      const { field, value, isHumanOverride } = action.payload;
      state.formValues[field] = value;
      if (isHumanOverride) {
        state.humanOverrides[field] = true;
      }
    },
    populateFormValues: (state, action) => {
      state.formValues = { ...state.formValues, ...action.payload };
      state.humanOverrides = {};
    },
    resetComplaintForm: (state) => {
      state.formValues = emptyFormValues;
      state.humanOverrides = {};
      state.saveSuccess = false;
      state.saveError = null;
    },
    saveComplaintStart: (state) => {
      state.loading = true;
      state.saveSuccess = false;
      state.saveError = null;
    },
    // Payload is the real complaint record returned by POST /complaints --
    // it has the actual database id, complaint_number, and status, unlike
    // the old version which fabricated a fake id client-side.
    saveComplaintSuccess: (state, action) => {
      state.loading = false;
      state.saveSuccess = true;
      state.complaints.unshift(action.payload);
    },
    saveComplaintFailure: (state, action) => {
      state.loading = false;
      state.saveSuccess = false;
      state.saveError = action.payload || 'Failed to save complaint.';
    },
    setComplaints: (state, action) => {
      state.complaints = action.payload;
      state.complaintsLoaded = true;
    },
    updateComplaintInList: (state, action) => {
      const idx = state.complaints.findIndex((c) => c.id === action.payload.id);
      if (idx !== -1) {
        state.complaints[idx] = action.payload;
      }
    },
    setSelectedComplaint: (state, action) => {
      state.selectedComplaintId = action.payload;
    },
    setFilters: (state, action) => {
      if (action.payload.severity !== undefined) state.filterSeverity = action.payload.severity;
      if (action.payload.status !== undefined) state.filterStatus = action.payload.status;
      if (action.payload.query !== undefined) state.searchQuery = action.payload.query;
    },
  },
});

export const {
  updateFormField,
  populateFormValues,
  resetComplaintForm,
  saveComplaintStart,
  saveComplaintSuccess,
  saveComplaintFailure,
  setComplaints,
  updateComplaintInList,
  setSelectedComplaint,
  setFilters,
} = complaintSlice.actions;

export default complaintSlice.reducer;
