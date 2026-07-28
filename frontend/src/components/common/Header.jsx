import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  Avatar,
  Chip,
  Menu,
  MenuItem,
  Tooltip,
  Badge,
} from '@mui/material';
import {
  ShieldAlert,
  Bell,
  UserCheck,
  Activity,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { switchRole } from '../../redux/authSlice';

export const Header = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [roleAnchorEl, setRoleAnchorEl] = React.useState(null);

  const handleOpenRoleMenu = (event) => {
    setRoleAnchorEl(event.currentTarget);
  };

  const handleCloseRoleMenu = () => {
    setRoleAnchorEl(null);
  };

  const handleSelectRole = (role) => {
    dispatch(switchRole(role));
    handleCloseRoleMenu();
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'QA_ANALYST':
        return 'QA Analyst';
      case 'QA_MANAGER':
        return 'QA Manager';
      case 'REGULATORY_OFFICER':
        return 'Regulatory Officer';
      default:
        return 'QA Analyst';
    }
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        color: '#0f172a',
        zIndex: (theme) => theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: '64px', px: { xs: 2, md: 3 } }}>
        {/* Brand Logo & System Identification */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #2563eb 0%, #0f766e 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)',
            }}
          >
            <ShieldAlert size={22} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontSize: '1.1rem', lineHeight: 1.2, fontWeight: 700, color: '#0f172a' }}>
              PharmaQMS <Typography component="span" sx={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', bgcolor: '#eff6ff', px: 1, py: 0.2, borderRadius: 1, ml: 0.5 }}>v2.0 AI</Typography>
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Activity size={11} color="#10b981" /> 21 CFR Part 11 Compliant System
            </Typography>
          </Box>
        </Box>

        {/* Right Header Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* AI Status Badge */}
          <Chip
            icon={<Sparkles size={14} color="#2563eb" />}
            label="LangGraph Gemma-9B Engine Active"
            size="small"
            sx={{
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              fontWeight: 600,
              fontSize: '0.75rem',
              border: '1px solid #bfdbfe',
              display: { xs: 'none', md: 'flex' },
            }}
          />

          {/* User Role Selector */}
          <Tooltip title="Switch GxP Role context">
            <Chip
              avatar={<UserCheck size={14} color="#0f766e" />}
              label={`Role: ${getRoleLabel(user?.role)}`}
              deleteIcon={<ChevronDown size={14} />}
              onDelete={handleOpenRoleMenu}
              onClick={handleOpenRoleMenu}
              variant="outlined"
              size="small"
              sx={{
                borderColor: '#cbd5e1',
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                '&:hover': { bgcolor: '#f8fafc' },
              }}
            />
          </Tooltip>
          <Menu
            anchorEl={roleAnchorEl}
            open={Boolean(roleAnchorEl)}
            onClose={handleCloseRoleMenu}
            PaperProps={{
              elevation: 3,
              sx: { borderRadius: 2, minWidth: 180, mt: 1 },
            }}
          >
            <MenuItem onClick={() => handleSelectRole('QA_ANALYST')} selected={user?.role === 'QA_ANALYST'}>
              QA Analyst (Intake & Audit)
            </MenuItem>
            <MenuItem onClick={() => handleSelectRole('QA_MANAGER')} selected={user?.role === 'QA_MANAGER'}>
              QA Manager (Approval & CAPA)
            </MenuItem>
            <MenuItem onClick={() => handleSelectRole('REGULATORY_OFFICER')} selected={user?.role === 'REGULATORY_OFFICER'}>
              Regulatory Officer (FDA/EMEA)
            </MenuItem>
          </Menu>

          {/* Notifications */}
          <IconButton size="small" sx={{ border: '1px solid #e2e8f0', p: 1 }}>
            <Badge badgeContent={3} color="primary">
              <Bell size={18} color="#475569" />
            </Badge>
          </IconButton>

          {/* User Avatar */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1, borderLeft: '1px solid #e2e8f0' }}>
            <Avatar src={user?.avatar} alt={user?.name} sx={{ width: 34, height: 34, border: '1.5px solid #2563eb' }} />
            <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.82rem', lineHeight: 1.1 }}>
                {user?.name}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem' }}>
                {user?.department}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
};
