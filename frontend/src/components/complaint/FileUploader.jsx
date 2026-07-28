import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  LinearProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
} from '@mui/material';
import { UploadCloud, FileText, Sparkles, CheckCircle, Info } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  startFileUpload,
  updateProgress,
  completeUpload,
  togglePastedTextModal,
  setPastedTextContent,
  setSourceText,
} from '../../redux/uploadSlice';
import { setAIExtractionData } from '../../redux/aiSlice';
import { populateFormValues } from '../../redux/complaintSlice';
import { extractDocumentData } from '../../services/aiService';
import { MOCK_COMPLAINT_TEXT_SAMPLE } from '../../services/mockData';

export const FileUploader = () => {
  const dispatch = useDispatch();
  const { uploadProgress, isAnalyzing, stageMessage, pastedTextModalOpen, pastedTextContent } = useSelector(
    (state) => state.upload
  );
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState(null);

  const handleProcessDocument = async (fileOrText) => {
    setFileError(null);

    // Validate PDF format if it is a File object
    if (typeof fileOrText !== 'string' && fileOrText?.name) {
      if (!fileOrText.name.toLowerCase().endsWith('.pdf')) {
        setFileError('Invalid file format. Only PDF files (.pdf) are allowed.');
        return;
      }
    }

    try {
      // Dispatch upload initiation
      dispatch(startFileUpload(typeof fileOrText === 'string' ? 'Pasted_Complaint_Text.txt' : fileOrText.name));

      // Simulated progress steps for LangGraph agent workflow
      const steps = [
        { progress: 25, stage: 'READING', message: 'Step 1/5: Document Reader Agent extracting plain text & tables...' },
        { progress: 50, stage: 'EXTRACTING', message: 'Step 2/5: Information Extraction Agent parsing Product, Lot & Dates...' },
        { progress: 75, stage: 'VALIDATING', message: 'Step 3/5: Validation Agent checking missing required fields...' },
        { progress: 90, stage: 'EXPLAINING', message: 'Step 4/5: Severity & Priority Agent evaluating 21 CFR Part 211 risk...' },
      ];

      for (const step of steps) {
        await new Promise((res) => setTimeout(res, 200));
        dispatch(updateProgress(step));
      }

      // Call service to get extracted AI fields & confidence metadata
      const extractionResult = await extractDocumentData(fileOrText);

      dispatch(completeUpload());
      dispatch(setSourceText(extractionResult.sourceTextPreview || ''));
      dispatch(setAIExtractionData(extractionResult));
      dispatch(populateFormValues(extractionResult.fields));
    } catch (err) {
      dispatch(completeUpload());
      const msg = err?.response?.data?.detail || err?.message || 'Failed to extract PDF data.';
      setFileError(`Extraction Error: ${msg}`);
    }
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessDocument(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleProcessDocument(e.target.files[0]);
    }
  };

  const handlePasteSubmit = () => {
    dispatch(togglePastedTextModal(false));
    if (pastedTextContent.trim()) {
      handleProcessDocument(pastedTextContent);
    }
  };

  const handleLoadSample = () => {
    dispatch(setPastedTextContent(MOCK_COMPLAINT_TEXT_SAMPLE));
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {fileError && (
        <Alert severity="error" onClose={() => setFileError(null)} sx={{ borderRadius: 2 }}>
          {fileError}
        </Alert>
      )}

      {/* Upload Drop Zone matching Screenshot */}
      <Box
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleFileDrop}
        sx={{
          border: '2px dashed',
          borderColor: dragOver ? '#2563eb' : '#cbd5e1',
          borderRadius: 3,
          p: 3,
          textAlign: 'center',
          backgroundColor: dragOver ? '#eff6ff' : '#fafafa',
          transition: 'all 0.2s ease-in-out',
          cursor: 'pointer',
          '&:hover': {
            borderColor: '#2563eb',
            backgroundColor: '#f4f7ff',
          },
        }}
      >
        <input
          type="file"
          id="complaint-file-input"
          style={{ display: 'none' }}
          accept=".pdf"
          onChange={handleFileSelect}
        />
        <label htmlFor="complaint-file-input" style={{ cursor: 'pointer', width: '100%', display: 'block' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              bgcolor: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <UploadCloud size={24} />
          </Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#334155', mb: 0.5 }}>
            Drag & drop PDF complaint document here
          </Typography>
          <Typography variant="body2" sx={{ color: '#2563eb', fontWeight: 600 }}>
            or click to browse PDF
          </Typography>
        </label>
      </Box>

      {/* Divider OR */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 0.5 }}>
        <Box sx={{ flexGrow: 1, height: '1px', bgcolor: '#e2e8f0' }} />
        <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700 }}>
          OR
        </Typography>
        <Box sx={{ flexGrow: 1, height: '1px', bgcolor: '#e2e8f0' }} />
      </Box>

      {/* Paste Text / Email Button */}
      <Button
        variant="outlined"
        fullWidth
        startIcon={<FileText size={18} />}
        onClick={() => dispatch(togglePastedTextModal(true))}
        sx={{
          borderColor: '#cbd5e1',
          color: '#334155',
          bgcolor: '#ffffff',
          py: 1.2,
          '&:hover': {
            bgcolor: '#f8fafc',
            borderColor: '#94a3b8',
          },
        }}
      >
        Paste Complaint Text / Email
      </Button>

      {/* Supported Formats Alert Banner matching Screenshot */}
      <Alert
        icon={<Info size={16} color="#059669" />}
        severity="success"
        sx={{
          bgcolor: '#ecfdf5',
          color: '#065f46',
          border: '1px solid #a7f3d0',
          py: 0.2,
          '& .MuiAlert-message': { fontSize: '0.76rem', fontWeight: 500 },
        }}
      >
        Supported format: <strong>PDF (.pdf) only</strong> | Max file size: <strong>10MB</strong>
      </Alert>

      {/* Extraction Progress Bar matching Screenshot */}
      {isAnalyzing && (
        <Box sx={{ mt: 1, p: 2, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #bfdbfe' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#1e3a8a', letterSpacing: '0.05em' }}>
              EXTRACTION PROGRESS
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#2563eb' }}>
              {uploadProgress}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={uploadProgress}
            sx={{
              height: 8,
              borderRadius: 4,
              bgcolor: '#dbeafe',
              '& .MuiLinearProgress-bar': {
                bgcolor: '#2563eb',
                borderRadius: 4,
              },
            }}
          />
          <Typography variant="caption" sx={{ color: '#475569', display: 'block', mt: 1, fontSize: '0.74rem' }}>
            {stageMessage}
          </Typography>
        </Box>
      )}

      {/* Modal for Pasting Complaint Text */}
      <Dialog
        open={pastedTextModalOpen}
        onClose={() => dispatch(togglePastedTextModal(false))}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Sparkles size={20} color="#2563eb" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Paste Complaint Email / Unstructured Text
            </Typography>
          </Box>
          <Button size="small" variant="text" onClick={handleLoadSample} sx={{ textTransform: 'none' }}>
            Load Pharma Sample Text
          </Button>
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ color: '#64748b', mb: 1.5 }}>
            Paste the raw email, customer hotline report, or laboratory inspection text below. The AI pipeline will extract structured fields automatically.
          </Typography>
          <TextField
            multiline
            rows={8}
            fullWidth
            placeholder="Paste complaint text here..."
            value={pastedTextContent}
            onChange={(e) => dispatch(setPastedTextContent(e.target.value))}
            sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => dispatch(togglePastedTextModal(false))} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handlePasteSubmit}
            disabled={!pastedTextContent.trim()}
            startIcon={<Sparkles size={16} />}
          >
            Extract & Populate Form
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
