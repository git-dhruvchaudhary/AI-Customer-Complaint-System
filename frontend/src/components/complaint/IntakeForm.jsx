import React from 'react';
import {
  Box,
  Typography,
  Grid,
  TextField,
  MenuItem,
  Button,
  InputAdornment,
  Paper,
  Alert,
  LinearProgress,
  Chip,
} from '@mui/material';
import { Calendar, RotateCcw, Save, AlertTriangle, CheckCircle, Sparkles, ShieldAlert } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import {
  updateFormField,
  resetComplaintForm,
  saveComplaintStart,
  saveComplaintSuccess,
  saveComplaintFailure,
} from '../../redux/complaintSlice';
import { resetUploadState } from '../../redux/uploadSlice';
import { resetAIData } from '../../redux/aiSlice';
import { createComplaint } from '../../services/complaintService';
import { ConfidenceBadge } from '../common/ConfidenceBadge';
import { StatusChip } from '../common/StatusChip';

const REQUIRED_FIELDS = ['customer_name', 'product_name', 'batch_number', 'quantity_affected', 'detailed_description'];

export const IntakeForm = () => {
  const dispatch = useDispatch();
  const { formValues, humanOverrides, loading } = useSelector((state) => state.complaint);
  const { confidenceScores, duplicateComplaints, aiSummary } = useSelector((state) => state.ai);

  const missingFields = REQUIRED_FIELDS.filter((field) => !formValues[field] || !String(formValues[field]).trim());
  const completenessScore = Math.round(((REQUIRED_FIELDS.length - missingFields.length) / REQUIRED_FIELDS.length) * 100);

  const handleInputChange = (field) => (e) => {
    dispatch(
      updateFormField({
        field,
        value: e.target.value,
        isHumanOverride: true,
      })
    );
  };

  const handleReset = () => {
    dispatch(resetComplaintForm());
    dispatch(resetUploadState());
    dispatch(resetAIData());
  };

  const handleSave = async () => {
    dispatch(saveComplaintStart());
    try {
      const payload = {
        ...formValues,
        ai_summary: aiSummary || undefined,
      };
      const saved = await createComplaint(payload);
      dispatch(saveComplaintSuccess(saved));
    } catch (err) {
      console.error('Failed to save complaint:', err);
      dispatch(saveComplaintFailure(err?.response?.data?.detail || err.message));
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: 3,
        border: '1px solid #e2e8f0',
        bgcolor: '#ffffff',
      }}
    >
      {/* Header section */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', fontSize: '1.4rem', mb: 0.2 }}>
            Log Customer Complaint
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 500 }}>
            Pharmaceutical Quality Assurance & Regulatory Module
          </Typography>
        </Box>
        <StatusChip status="Pending Triage" />
      </Box>

      {/* AI ASSISTANCE WIDGET 1: COMPLAINT COMPLETENESS CHECKER */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 3,
          borderRadius: 2.5,
          bgcolor: completenessScore === 100 ? '#f0fdf4' : '#fffbeb',
          border: `1px solid ${completenessScore === 100 ? '#bbf7d0' : '#fef08a'}`,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {completenessScore === 100 ? (
              <CheckCircle size={18} color="#16a34a" />
            ) : (
              <AlertTriangle size={18} color="#d97706" />
            )}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem', color: completenessScore === 100 ? '#15803d' : '#b45309' }}>
              Complaint Completeness Checker ({completenessScore}%)
            </Typography>
          </Box>
          <Chip
            label={completenessScore === 100 ? 'Fully Complete' : `${missingFields.length} Missing Field(s)`}
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.7rem',
              bgcolor: completenessScore === 100 ? '#dcfce7' : '#fef3c7',
              color: completenessScore === 100 ? '#166534' : '#92400e',
            }}
          />
        </Box>
        <LinearProgress
          variant="determinate"
          value={completenessScore}
          sx={{
            height: 6,
            borderRadius: 3,
            bgcolor: completenessScore === 100 ? '#bbf7d0' : '#fde68a',
            '& .MuiLinearProgress-bar': {
              bgcolor: completenessScore === 100 ? '#16a34a' : '#d97706',
              borderRadius: 3,
            },
          }}
        />
        {missingFields.length > 0 && (
          <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ color: '#92400e', fontWeight: 600 }}>
              Required fields missing:
            </Typography>
            {missingFields.map((field) => (
              <Chip
                key={field}
                label={field.replace('_', ' ').toUpperCase()}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.65rem', fontWeight: 700, borderColor: '#f59e0b', color: '#b45309', height: 20 }}
              />
            ))}
          </Box>
        )}
      </Paper>

      {/* AI ASSISTANCE WIDGET 2: DUPLICATE COMPLAINT DETECTION */}
      {duplicateComplaints && duplicateComplaints.length > 0 && (
        <Alert
          severity="warning"
          icon={<ShieldAlert size={20} color="#d97706" />}
          sx={{ mb: 3, borderRadius: 2.5, border: '1px solid #fde68a', bgcolor: '#fffbeb' }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#92400e' }}>
            Duplicate / Batch Cluster Alert Detected!
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', color: '#b45309', mb: 1 }}>
            Found {duplicateComplaints.length} existing complaint(s) in database matching batch <strong>{formValues.batch_number || formValues.product_name}</strong>:
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {duplicateComplaints.map((dupe) => (
              <Typography key={dupe.id} variant="caption" sx={{ color: '#78350f', fontWeight: 600 }}>
                • [{dupe.id}] {dupe.customer_name} - {dupe.product_name} ({dupe.status})
              </Typography>
            ))}
          </Box>
        </Alert>
      )}

      {/* SECTION 1: ORIGIN & CUSTOMER DETAILS */}
      <Box sx={{ mb: 3.5 }}>
        <Typography
          variant="overline"
          sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.06em', display: 'block', mb: 1.5 }}
        >
          1. ORIGIN & CUSTOMER DETAILS
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Complaint Source
              </Typography>
              {formValues.complaint_source && confidenceScores.complaint_source && (
                <ConfidenceBadge score={confidenceScores.complaint_source} fieldName="Source" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.complaint_source || ''}
              onChange={handleInputChange('complaint_source')}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderColor: humanOverrides.complaint_source ? '#3b82f6' : undefined,
                },
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Customer Name
              </Typography>
              {formValues.customer_name && confidenceScores.customer_name && (
                <ConfidenceBadge score={confidenceScores.customer_name} fieldName="Customer Name" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.customer_name || ''}
              onChange={handleInputChange('customer_name')}
            />
          </Grid>
        </Grid>
      </Box>

      {/* SECTION 2: PRODUCT & BATCH IDENTIFICATION */}
      <Box sx={{ mb: 3.5 }}>
        <Typography
          variant="overline"
          sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.06em', display: 'block', mb: 1.5 }}
        >
          2. PRODUCT & BATCH IDENTIFICATION
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Product Name
              </Typography>
              {formValues.product_name && confidenceScores.product_name && (
                <ConfidenceBadge score={confidenceScores.product_name} fieldName="Product Name" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.product_name || ''}
              onChange={handleInputChange('product_name')}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Product Strength/Grade
              </Typography>
              {formValues.product_strength_grade && confidenceScores.product_strength_grade && (
                <ConfidenceBadge score={confidenceScores.product_strength_grade} fieldName="Strength/Grade" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.product_strength_grade || ''}
              onChange={handleInputChange('product_strength_grade')}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Batch/Lot Number
              </Typography>
              {formValues.batch_number && confidenceScores.batch_number && (
                <ConfidenceBadge score={confidenceScores.batch_number} fieldName="Batch Number" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.batch_number || ''}
              onChange={handleInputChange('batch_number')}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Manufacturing Date
              </Typography>
              {formValues.manufacturing_date && confidenceScores.manufacturing_date && (
                <ConfidenceBadge score={confidenceScores.manufacturing_date} fieldName="Mfg Date" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.manufacturing_date || ''}
              onChange={handleInputChange('manufacturing_date')}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Calendar size={16} color="#94a3b8" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Expiry Date
              </Typography>
              {formValues.expiry_date && confidenceScores.expiry_date && (
                <ConfidenceBadge score={confidenceScores.expiry_date} fieldName="Expiry Date" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.expiry_date || ''}
              onChange={handleInputChange('expiry_date')}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Calendar size={16} color="#94a3b8" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Quantity Affected
              </Typography>
              {formValues.quantity_affected && confidenceScores.quantity_affected && (
                <ConfidenceBadge score={confidenceScores.quantity_affected} fieldName="Quantity" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.quantity_affected || ''}
              onChange={handleInputChange('quantity_affected')}
            />
          </Grid>
        </Grid>
      </Box>

      {/* SECTION 3: COMPLAINT DETAILS */}
      <Box sx={{ mb: 3.5 }}>
        <Typography
          variant="overline"
          sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.06em', display: 'block', mb: 1.5 }}
        >
          3. COMPLAINT DETAILS
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Complaint Type
              </Typography>
              {formValues.complaint_type && confidenceScores.complaint_type && (
                <ConfidenceBadge score={confidenceScores.complaint_type} fieldName="Complaint Type" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.complaint_type || ''}
              onChange={handleInputChange('complaint_type')}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Complaint Date
              </Typography>
              {formValues.complaint_date && confidenceScores.complaint_date && (
                <ConfidenceBadge score={confidenceScores.complaint_date} fieldName="Complaint Date" />
              )}
            </Box>
            <TextField
              fullWidth
              size="small"
              placeholder="Awaiting AI extraction..."
              value={formValues.complaint_date || ''}
              onChange={handleInputChange('complaint_date')}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Calendar size={16} color="#94a3b8" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Detailed Complaint Description
              </Typography>
              {formValues.detailed_description && confidenceScores.detailed_description && (
                <ConfidenceBadge score={confidenceScores.detailed_description} fieldName="Description" />
              )}
            </Box>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder="Awaiting AI extraction..."
              value={formValues.detailed_description || ''}
              onChange={handleInputChange('detailed_description')}
            />
          </Grid>
        </Grid>
      </Box>

      {/* AI ASSISTANCE WIDGET 3: AI COMPLAINT SUMMARY PREVIEW */}
      {(aiSummary || (formValues.detailed_description && formValues.product_name)) && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 3.5,
            borderRadius: 2.5,
            bgcolor: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.8 }}>
            <Sparkles size={16} color="#2563eb" />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#1e293b' }}>
              AI Generated Complaint Summary
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.82rem', lineHeight: 1.45, fontStyle: 'italic' }}>
            "{aiSummary || `${formValues.customer_name || 'Customer'} reported defect with ${formValues.product_name || 'product'}${formValues.batch_number ? ` in Batch ${formValues.batch_number}` : ''}. AI classified complaint as ${formValues.initial_severity || 'Major'} Risk (${formValues.complaint_type || 'Packaging Defect'}).`}`
          </Typography>
        </Paper>
      )}

      {/* SECTION 4: INITIAL ASSESSMENT & PRIORITY */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="overline"
          sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.72rem', letterSpacing: '0.06em', display: 'block', mb: 1.5 }}
        >
          4. INITIAL ASSESSMENT & PRIORITY (AI RISK CLASSIFICATION)
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Initial Severity / Risk
              </Typography>
              {formValues.initial_severity && confidenceScores.initial_severity && (
                <ConfidenceBadge score={confidenceScores.initial_severity} fieldName="Severity" />
              )}
            </Box>
            <TextField
              select
              fullWidth
              size="small"
              value={formValues.initial_severity || ''}
              onChange={handleInputChange('initial_severity')}
              displayEmpty
            >
              <MenuItem value="" disabled>Awaiting AI extraction...</MenuItem>
              <MenuItem value="Critical">Critical (USP Out of Spec / Adverse Event)</MenuItem>
              <MenuItem value="Major">Major (Product Quality / Labeling)</MenuItem>
              <MenuItem value="Minor">Minor (Cosmetic / Packaging Defect)</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
                Priority
              </Typography>
              {formValues.priority && confidenceScores.priority && (
                <ConfidenceBadge score={confidenceScores.priority} fieldName="Priority" />
              )}
            </Box>
            <TextField
              select
              fullWidth
              size="small"
              value={formValues.priority || ''}
              onChange={handleInputChange('priority')}
              displayEmpty
            >
              <MenuItem value="" disabled>Awaiting AI extraction...</MenuItem>
              <MenuItem value="High">High (Immediate Triage)</MenuItem>
              <MenuItem value="Medium">Medium (7-Day SLA)</MenuItem>
              <MenuItem value="Low">Low (Routine Queue)</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
        <Button
          variant="outlined"
          startIcon={<RotateCcw size={16} />}
          onClick={handleReset}
          sx={{
            borderColor: '#cbd5e1',
            color: '#475569',
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          Reset Form
        </Button>
        <Button
          variant="contained"
          startIcon={<Save size={16} />}
          onClick={handleSave}
          disabled={loading}
          sx={{
            bgcolor: '#2563eb',
            px: 3,
            '&:hover': { bgcolor: '#1d4ed8' },
          }}
        >
          {loading ? 'Saving...' : 'Save Complaint'}
        </Button>
      </Box>
    </Paper>
  );
};
