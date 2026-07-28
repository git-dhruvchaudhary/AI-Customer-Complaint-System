import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

export const ConfidenceBadge = ({ score = 0.9, fieldName = 'Field' }) => {
  const percentage = Math.round(score * 100);

  let color = '#10b981';
  let bgColor = '#ecfdf5';
  let borderColor = '#a7f3d0';
  let Icon = CheckCircle2;
  let labelText = `AI Confidence: ${percentage}% (High)`;

  if (score < 0.6) {
    color = '#ef4444';
    bgColor = '#fef2f2';
    borderColor = '#fecaca';
    Icon = ShieldAlert;
    labelText = `AI Confidence: ${percentage}% (Low - QA Override Recommended)`;
  } else if (score < 0.85) {
    color = '#f59e0b';
    bgColor = '#fffbeb';
    borderColor = '#fde68a';
    Icon = AlertTriangle;
    labelText = `AI Confidence: ${percentage}% (Medium Review)`;
  }

  return (
    <Tooltip title={`${fieldName}: ${labelText}`} arrow placement="top">
      <Chip
        icon={<Icon size={12} color={color} />}
        label={`${percentage}%`}
        size="small"
        sx={{
          height: 20,
          fontSize: '0.68rem',
          fontWeight: 700,
          color: color,
          backgroundColor: bgColor,
          border: `1px solid ${borderColor}`,
          '& .MuiChip-icon': {
            marginLeft: '4px',
          },
        }}
      />
    </Tooltip>
  );
};
