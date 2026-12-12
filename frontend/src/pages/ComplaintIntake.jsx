
import React, { useState } from 'react';
import { Box, Grid, Alert, Button } from '@mui/material';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { IntakeForm } from '../components/complaint/IntakeForm';
import { QAChatAssistant } from '../components/ai/QAChatAssistant';
import { AIReasoningDrawer } from '../components/complaint/AIReasoningDrawer';

export const ComplaintIntake = () => {
  const { saveSuccess, saveError } = useSelector((state) => state.complaint);
  const { overallConfidence } = useSelector((state) => state.ai);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Save Success Alert Banner */}
      {saveSuccess && (
        <Alert
          icon={<CheckCircle2 size={18} color="#059669" />}
          severity="success"
          sx={{ mb: 2.5, borderRadius: 2, bgcolor: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}
        >
          Complaint record successfully saved into QMS database and queued for QA Manager review!
        </Alert>
      )}

      {/* Save Error Alert Banner */}
      {saveError && (
        <Alert
          severity="error"
          sx={{ mb: 2.5, borderRadius: 2 }}
        >
          Failed to save complaint: {saveError}
        </Alert>
      )}

      {/* AI Explainability Bar */}
      {overallConfidence > 0 && (
        <Box
          sx={{
            mb: 2.5,
            p: 1.5,
            px: 2.5,
            bgcolor: '#eff6ff',
            borderRadius: 2,
            border: '1px solid #bfdbfe',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Sparkles size={18} color="#2563eb" />
            <Box>
              <span style={{ fontWeight: 700, color: '#1e3a8a', fontSize: '0.85rem' }}>
                AI Multi-Agent Extraction Active
              </span>
              <span style={{ color: '#3b82f6', fontSize: '0.8rem', marginLeft: '8px' }}>
                Overall Extraction Confidence: {Math.round(overallConfidence * 100)}%
              </span>
            </Box>
          </Box>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setDrawerOpen(true)}
            sx={{ borderColor: '#2563eb', color: '#2563eb', fontWeight: 600, fontSize: '0.75rem' }}
          >
            View AI Reasoning & Citations
          </Button>
        </Box>
      )}

      {/* Main Two-Column Layout (Matching User Screenshot) */}
      <Grid container spacing={3} alignItems="stretch">
        {/* Left Side: Form Container */}
        <Grid item xs={12} lg={7.5}>
          <IntakeForm />
        </Grid>

        {/* Right Side: AI Assistant & Upload Container */}
        <Grid item xs={12} lg={4.5} sx={{ display: 'flex', flexDirection: 'column' }}>
          <QAChatAssistant />
        </Grid>
      </Grid>

      {/* AI Explainability Drawer */}
      <AIReasoningDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </Box>
  );
};
