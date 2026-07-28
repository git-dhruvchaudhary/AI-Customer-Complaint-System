import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  RadioGroup,
  FormControlLabel,
  Radio,
  Slider,
  Switch,
  Button,
  Divider,
} from '@mui/material';
import { Bot, Sliders, Shield, Save } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { updateAIModel } from '../redux/aiSlice';

export const Settings = () => {
  const dispatch = useDispatch();
  const { aiModelUsed } = useSelector((state) => state.ai);
  const [confidenceThreshold, setConfidenceThreshold] = React.useState(85);

  const handleModelChange = (e) => {
    dispatch(updateAIModel(e.target.value));
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
          AI Engine & QMS System Settings
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
          Configure LLM model engine, confidence score thresholds, and 21 CFR Part 11 audit settings.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Model Selection */}
        <Grid item xs={12} md={6}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Bot size={20} color="#2563eb" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                LLM Inference Model Engine
              </Typography>
            </Box>
            <RadioGroup value={aiModelUsed} onChange={handleModelChange}>
              <FormControlLabel
                value="Gemma 2 9B IT (Default)"
                control={<Radio />}
                label={
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Gemma 2 9B IT (Default - Ultra Fast)
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      Optimized for rapid entity extraction and GxP entity validation.
                    </Typography>
                  </Box>
                }
                sx={{ mb: 2, p: 1.5, border: '1px solid #e2e8f0', borderRadius: 2, m: 0 }}
              />
              <FormControlLabel
                value="Llama 3.3 70B (High Reasoning)"
                control={<Radio />}
                label={
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Llama 3.3 70B Versatile (Deep Reasoning)
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      Advanced regulatory reasoning and root cause failure analysis.
                    </Typography>
                  </Box>
                }
                sx={{ p: 1.5, border: '1px solid #e2e8f0', borderRadius: 2, m: 0 }}
              />
            </RadioGroup>
          </Paper>
        </Grid>

        {/* Confidence Threshold */}
        <Grid item xs={12} md={6}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Sliders size={20} color="#0f766e" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                QA Confidence Flagging Thresholds
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 2 }}>
              Extracted fields below this percentage will be flagged for mandatory Human-in-the-Loop review.
            </Typography>

            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                High-Confidence Threshold: {confidenceThreshold}%
              </Typography>
              <Slider
                value={confidenceThreshold}
                onChange={(e, val) => setConfidenceThreshold(val)}
                step={5}
                marks
                min={50}
                max={95}
                valueLabelDisplay="auto"
              />
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Enforce Mandatory HITL on Missing Fields
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b' }}>
                  Prevent form submission if any batch or date field is missing.
                </Typography>
              </Box>
              <Switch defaultChecked />
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};
