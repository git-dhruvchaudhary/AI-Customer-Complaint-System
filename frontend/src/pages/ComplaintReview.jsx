import React, { useState } from 'react';
import { Box, Grid, Paper, Typography, Button, Alert, Divider } from '@mui/material';
import { FileSearch, CheckCircle, AlertTriangle, Sparkles, Layers } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ConfidenceBadge } from '../components/common/ConfidenceBadge';
import { StatusChip } from '../components/common/StatusChip';
import { SimilarComplaintsList } from '../components/complaint/SimilarComplaintsList';
import {
  saveComplaintStart,
  saveComplaintSuccess,
  saveComplaintFailure,
  resetComplaintForm,
} from '../redux/complaintSlice';
import { resetAIData } from '../redux/aiSlice';
import { resetUploadState } from '../redux/uploadSlice';
import { createComplaint } from '../services/complaintService';

export const ComplaintReview = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { formValues, humanOverrides, saveError } = useSelector((state) => state.complaint);
  const { confidenceScores, severityReasoning, priorityReasoning } = useSelector((state) => state.ai);
  const { sourceText } = useSelector((state) => state.upload);
  const [submitting, setSubmitting] = useState(false);

  const handleApprove = async () => {
    setSubmitting(true);
    dispatch(saveComplaintStart());
    try {
      const saved = await createComplaint({ ...formValues, status: 'Under Investigation' });
      dispatch(saveComplaintSuccess(saved));
      navigate('/complaints');
    } catch (err) {
      console.error('Failed to approve/save complaint:', err);
      dispatch(saveComplaintFailure(err?.response?.data?.detail || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = () => {
    dispatch(resetComplaintForm());
    dispatch(resetAIData());
    dispatch(resetUploadState());
    navigate('/intake');
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
            Human-in-the-Loop (HITL) Complaint Verification
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
            Verify AI-extracted entities against original source document before GxP database sign-off.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button variant="outlined" color="inherit" onClick={handleReject} disabled={submitting}>
            Reject AI Extraction
          </Button>
          <Button variant="contained" color="primary" startIcon={<CheckCircle size={16} />} onClick={handleApprove} disabled={submitting}>
            {submitting ? 'Saving...' : 'Approve & Sign Off (21 CFR Part 11)'}
          </Button>
        </Box>
      </Box>

      {saveError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          Failed to save complaint: {saveError}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Left Column: Original Document Viewer */}
        <Grid item xs={12} md={5}>
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff', height: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <FileSearch size={20} color="#2563eb" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Source Document Preview
              </Typography>
            </Box>
            <Box
              sx={{
                p: 2,
                bgcolor: '#f8fafc',
                borderRadius: 2,
                border: '1px dashed #cbd5e1',
                fontFamily: 'monospace',
                fontSize: '0.78rem',
                color: '#334155',
                whiteSpace: 'pre-wrap',
                maxHeight: 520,
                overflowY: 'auto',
              }}
            >
              {sourceText || 'No document uploaded yet. Go to Log Complaint to upload or paste a complaint first.'}
            </Box>
          </Paper>
        </Grid>

        {/* Right Column: AI Extraction Verification */}
        <Grid item xs={12} md={7}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Extracted Fields & AI Rationale
              </Typography>
              <StatusChip status={formValues.status || 'Pending Triage'} />
            </Box>

            {Object.keys(humanOverrides).length > 0 && (
              <Alert severity="info" icon={<AlertTriangle size={16} />} sx={{ mb: 2, py: 0.5 }}>
                Human QA analyst modified {Object.keys(humanOverrides).length} field(s). Audit log will preserve original AI predictions.
              </Alert>
            )}

            <Grid container spacing={2} sx={{ mb: 3 }}>
              {Object.entries(formValues).map(([key, val]) => (
                <Grid item xs={12} sm={6} key={key}>
                  <Box sx={{ p: 1.5, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #f1f5f9' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', textTransform: 'capitalize' }}>
                        {key.replace(/_/g, ' ')}
                      </Typography>
                      {confidenceScores[key] && <ConfidenceBadge score={confidenceScores[key]} fieldName={key} />}
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: val ? '#0f172a' : '#94a3b8' }}>
                      {val || 'Not Extracted'}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            <Divider sx={{ my: 2 }} />

            {/* AI Reasoning Section */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e3a8a', mb: 1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
                <Sparkles size={16} color="#2563eb" /> AI Severity & Priority Explanation
              </Typography>
              <Alert severity="warning" sx={{ bgcolor: '#fffbeb', border: '1px solid #fde68a', mb: 1 }}>
                <strong>Severity Rationale:</strong> {severityReasoning}
              </Alert>
              <Alert severity="info" sx={{ bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                <strong>Priority Rationale:</strong> {priorityReasoning}
              </Alert>
            </Box>

            {/* Historical Similar Complaints */}
            <SimilarComplaintsList />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};
