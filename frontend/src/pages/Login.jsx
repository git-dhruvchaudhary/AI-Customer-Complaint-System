import React from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Chip,
} from '@mui/material';
import { ShieldAlert, LogIn, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../redux/authSlice';

export const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = (e) => {
    e.preventDefault();
    dispatch(
      loginSuccess({
        token: 'mock-jwt-token-2026',
        user: {
          id: 'usr-101',
          name: 'Dr. Sarah Jenkins',
          email: 's.jenkins@pharmaqms.com',
          role: 'QA_ANALYST',
          department: 'API & FDF Quality Assurance',
          avatar: 'https://images.unsplash.com/photo-1594824813566-82823d2b0700?w=150',
        },
      })
    );
    navigate('/dashboard');
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f1f5f9',
        p: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          maxWidth: 440,
          width: '100%',
          p: 4,
          borderRadius: 4,
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.05)',
        }}
      >
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Box
            sx={{
              width: 54,
              height: 54,
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #2563eb 0%, #0f766e 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              mx: 'auto',
              mb: 2,
              boxShadow: '0 6px 16px rgba(37, 99, 235, 0.3)',
            }}
          >
            <ShieldAlert size={28} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
            PharmaQMS v2.0 AI
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
            Enterprise Customer Complaint Management System
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleLogin} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Corporate Email"
            fullWidth
            size="small"
            defaultValue="s.jenkins@pharmaqms.com"
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            size="small"
            defaultValue="••••••••••••"
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            startIcon={<LogIn size={18} />}
            sx={{ bgcolor: '#2563eb', py: 1.2, mt: 1, '&:hover': { bgcolor: '#1d4ed8' } }}
          >
            Sign In to QMS Workspace
          </Button>
        </Box>

        <Box sx={{ textAlign: 'center', mt: 3, pt: 2, borderTop: '1px solid #f1f5f9' }}>
          <Chip icon={<Lock size={12} />} label="21 CFR Part 11 Audit Security Active" size="small" variant="outlined" />
        </Box>
      </Paper>
    </Box>
  );
};
