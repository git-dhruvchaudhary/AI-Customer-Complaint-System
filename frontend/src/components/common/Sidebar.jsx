import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Chip,
  Divider,
} from '@mui/material';
import {
  LayoutDashboard,
  FilePlus,
  Bot,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

const navItems = [
  { label: 'Log Complaint', path: '/intake', icon: FilePlus, badge: 'Intake' },
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
];

const drawerWidth = 240;

export const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundColor: '#ffffff',
          borderRight: '1px solid #e2e8f0',
          top: 0,
          height: '100vh',
        },
      }}
    >
      {/* Brand Header inside Sidebar */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid #f1f5f9' }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            bgcolor: '#2563eb',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 4px rgba(37,99,235,0.2)',
          }}
        >
          <ShieldCheck size={22} />
        </Box>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a', lineHeight: 1.2 }}>
              PharmaQMS
            </Typography>
            <Chip
              label="v2.0"
              size="small"
              sx={{ height: 16, fontSize: '0.6rem', fontWeight: 800, bgcolor: '#eff6ff', color: '#2563eb' }}
            />
          </Box>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.68rem', display: 'block' }}>
            21 CFR Part 11 System
          </Typography>
        </Box>
      </Box>

      <Box sx={{ p: 2 }}>
        <Typography variant="overline" sx={{ color: '#94a3b8', fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.68rem' }}>
          MAIN MENU
        </Typography>
        <List sx={{ pt: 1 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  onClick={() => navigate(item.path)}
                  sx={{
                    borderRadius: '8px',
                    bgcolor: isActive ? '#eff6ff' : 'transparent',
                    color: isActive ? '#2563eb' : '#475569',
                    py: 1,
                    px: 1.5,
                    borderLeft: isActive ? '3.5px solid #2563eb' : '3.5px solid transparent',
                    '&:hover': {
                      bgcolor: isActive ? '#eff6ff' : '#f8fafc',
                      color: '#2563eb',
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 34, color: isActive ? '#2563eb' : '#64748b' }}>
                    <Icon size={19} />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.86rem',
                      fontWeight: isActive ? 600 : 500,
                    }}
                  />
                  {item.badge && (
                    <Chip
                      label={item.badge}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        bgcolor: item.badge === 'AI' ? '#f0fdf4' : '#eff6ff',
                        color: item.badge === 'AI' ? '#166534' : '#1d4ed8',
                        border: `1px solid ${item.badge === 'AI' ? '#bbf7d0' : '#bfdbfe'}`,
                      }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider sx={{ my: 1, borderColor: '#f1f5f9' }} />

      {/* Enterprise Information Card */}
      <Box sx={{ p: 2, mt: 'auto', mb: 2 }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Bot size={18} color="#2563eb" />
            <Typography variant="subtitle2" sx={{ fontSize: '0.8rem', fontWeight: 700 }}>
              AI Engine Status
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontSize: '0.72rem', mb: 1 }}>
            LangGraph multi-agent triage active.
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
            <Layers size={13} color="#0f766e" />
            <Typography variant="caption" sx={{ fontSize: '0.7rem', fontWeight: 600, color: '#0f766e' }}>
              QMS Database Sync: OK
            </Typography>
          </Box>
        </Box>
      </Box>
    </Drawer>
  );
};
