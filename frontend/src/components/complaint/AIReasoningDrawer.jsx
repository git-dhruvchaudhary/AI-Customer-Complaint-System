import React from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Divider,
  Alert,
  Chip,
} from '@mui/material';
import { X, Sparkles, ShieldCheck, FileCheck, Layers, Search, ClipboardList } from 'lucide-react';
import { useSelector } from 'react-redux';
import { ConfidenceBadge } from '../common/ConfidenceBadge';

export const AIReasoningDrawer = ({ open, onClose }) => {
  const {
    severityReasoning,
    priorityReasoning,
    overallConfidence,
    confidenceScores,
    aiModelUsed,
    rootCauseSuggestion,
    capaRecommendation,
  } = useSelector((state) => state.ai);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { width: { xs: '100%', sm: 420 }, p: 3 },
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Sparkles size={20} color="#2563eb" />
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.1rem' }}>
            AI Explainability & Reasoning
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <X size={18} />
        </IconButton>
      </Box>

      <Divider sx={{ mb: 2 }} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        {/* Model Info Badge */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: '#f8fafc', p: 1.5, borderRadius: 2, border: '1px solid #e2e8f0' }}>
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
            Model Engine:
          </Typography>
          <Chip label={aiModelUsed} size="small" color="primary" variant="outlined" sx={{ fontWeight: 700, fontSize: '0.7rem' }} />
        </Box>

        {/* Overall Confidence */}
        <Box sx={{ bgcolor: '#eff6ff', p: 2, borderRadius: 2, border: '1px solid #bfdbfe' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1e3a8a' }}>
              Overall Extraction Confidence
            </Typography>
            <ConfidenceBadge score={overallConfidence} fieldName="Overall" />
          </Box>
          <Typography variant="caption" sx={{ color: '#3b82f6', display: 'block' }}>
            Validated against GxP regulatory schema standards.
          </Typography>
        </Box>

        {/* Severity Classification Explainability */}
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <ShieldCheck size={16} color="#ef4444" /> Severity Classification Rationale
          </Typography>
          <Alert severity="warning" icon={false} sx={{ bgcolor: '#fffbeb', border: '1px solid #fde68a', color: '#78350f', fontSize: '0.82rem' }}>
            {severityReasoning}
          </Alert>
        </Box>

        {/* Priority Recommendation Rationale */}
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <FileCheck size={16} color="#2563eb" /> Priority Recommendation Rationale
          </Typography>
          <Alert severity="info" icon={false} sx={{ bgcolor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', fontSize: '0.82rem' }}>
            {priorityReasoning}
          </Alert>
        </Box>

        {/* Root Cause Suggestion (bonus feature) */}
        {rootCauseSuggestion && (
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <Search size={16} color="#7c3aed" /> Root Cause Suggestion
            </Typography>
            <Alert severity="info" icon={false} sx={{ bgcolor: '#f5f3ff', border: '1px solid #ddd6fe', color: '#4c1d95', fontSize: '0.82rem' }}>
              {rootCauseSuggestion}
            </Alert>
          </Box>
        )}

        {/* CAPA Recommendation (bonus feature) */}
        {capaRecommendation && (
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <ClipboardList size={16} color="#0f766e" /> CAPA Recommendation
            </Typography>
            <Alert severity="success" icon={false} sx={{ bgcolor: '#f0fdfa', border: '1px solid #99f6e4', color: '#134e4a', fontSize: '0.82rem', whiteSpace: 'pre-line' }}>
              {capaRecommendation}
            </Alert>
          </Box>
        )}

        {/* Field Level Confidence Matrix */}
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a', mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Layers size={16} color="#0f766e" /> Per-Field Confidence Breakdown
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {Object.entries(confidenceScores).map(([field, score]) => (
              <Box key={field} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.5, borderBottom: '1px border-dash #f1f5f9' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: '#475569', textTransform: 'capitalize' }}>
                  {field.replace(/_/g, ' ')}
                </Typography>
                <ConfidenceBadge score={score} fieldName={field} />
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
};
