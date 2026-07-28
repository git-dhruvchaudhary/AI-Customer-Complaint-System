import React from 'react';
import { Chip } from '@mui/material';

export const StatusChip = ({ status = 'Pending Triage', size = 'small' }) => {
  let color = '#d97706';
  let bgColor = '#fef3c7';
  let borderColor = '#fde68a';

  switch (status) {
    case 'Pending Triage':
      color = '#d97706';
      bgColor = '#fef3c7';
      borderColor = '#fde68a';
      break;
    case 'Under Investigation':
      color = '#2563eb';
      bgColor = '#eff6ff';
      borderColor = '#bfdbfe';
      break;
    case 'CAPA Initiated':
      color = '#7c3aed';
      bgColor = '#f5f3ff';
      borderColor = '#ddd6fe';
      break;
    case 'Closed / Archived':
      color = '#059669';
      bgColor = '#ecfdf5';
      borderColor = '#a7f3d0';
      break;
    case 'Critical':
      color = '#dc2626';
      bgColor = '#fef2f2';
      borderColor = '#fecaca';
      break;
    default:
      break;
  }

  return (
    <Chip
      label={status}
      size={size}
      sx={{
        fontWeight: 700,
        fontSize: size === 'small' ? '0.72rem' : '0.8rem',
        color: color,
        backgroundColor: bgColor,
        border: `1px solid ${borderColor}`,
        borderRadius: '6px',
        px: 0.5,
      }}
    />
  );
};
