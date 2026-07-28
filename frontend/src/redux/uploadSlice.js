import { createSlice } from '@reduxjs/toolkit';

const uploadSlice = createSlice({
  name: 'upload',
  initialState: {
    activeFile: null,
    uploadProgress: 0,
    isAnalyzing: false,
    extractedStage: 'IDLE', // IDLE | READING | EXTRACTING | VALIDATING | CLASSIFYING | EXPLAINING | COMPLETED
    stageMessage: '',
    pastedTextModalOpen: false,
    pastedTextContent: '',
    sourceText: '',
    error: null,
  },
  reducers: {
    startFileUpload: (state, action) => {
      state.activeFile = action.payload;
      state.uploadProgress = 10;
      state.isAnalyzing = true;
      state.extractedStage = 'READING';
      state.stageMessage = 'Analyzing document content and extracting key details... Please wait, this may take a few moments.';
      state.error = null;
    },
    updateProgress: (state, action) => {
      state.uploadProgress = action.payload.progress;
      state.extractedStage = action.payload.stage || state.extractedStage;
      if (action.payload.message) {
        state.stageMessage = action.payload.message;
      }
    },
    completeUpload: (state) => {
      state.uploadProgress = 100;
      state.isAnalyzing = false;
      state.extractedStage = 'COMPLETED';
      state.stageMessage = 'Extraction complete! Values populated into form below.';
    },
    failUpload: (state, action) => {
      state.isAnalyzing = false;
      state.uploadProgress = 0;
      state.extractedStage = 'IDLE';
      state.error = action.payload;
    },
    togglePastedTextModal: (state, action) => {
      state.pastedTextModalOpen = typeof action.payload === 'boolean' ? action.payload : !state.pastedTextModalOpen;
    },
    setPastedTextContent: (state, action) => {
      state.pastedTextContent = action.payload;
    },
    setSourceText: (state, action) => {
      state.sourceText = action.payload;
    },
    resetUploadState: (state) => {
      state.activeFile = null;
      state.uploadProgress = 0;
      state.isAnalyzing = false;
      state.extractedStage = 'IDLE';
      state.stageMessage = '';
      state.pastedTextContent = '';
      state.sourceText = '';
      state.error = null;
    },
  },
});

export const {
  startFileUpload,
  updateProgress,
  completeUpload,
  failUpload,
  togglePastedTextModal,
  setPastedTextContent,
  setSourceText,
  resetUploadState,
} = uploadSlice.actions;

export default uploadSlice.reducer;
