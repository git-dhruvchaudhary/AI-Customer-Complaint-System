import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  InputAdornment,
  MenuItem,
  Button,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Search, Download, Filter, Eye } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { setFilters, setComplaints } from '../redux/complaintSlice';
import { fetchComplaints } from '../services/complaintService';
import { StatusChip } from '../components/common/StatusChip';
import { useNavigate } from 'react-router-dom';

export const ComplaintList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { complaints, complaintsLoaded, searchQuery, filterSeverity, filterStatus } = useSelector((state) => state.complaint);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchComplaints()
      .then((data) => {
        if (!cancelled) dispatch(setComplaints(data));
      })
      .catch((err) => {
        console.error('Failed to load complaints:', err);
        if (!cancelled) setLoadError('Could not reach the backend. Showing locally saved records only.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [dispatch]);

  const filteredComplaints = complaints.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (c.product_name || '').toLowerCase().includes(q) ||
      (c.batch_number || '').toLowerCase().includes(q) ||
      (c.complaint_number || '').toLowerCase().includes(q) ||
      (c.id || '').toLowerCase().includes(q);
    const matchesSeverity = filterSeverity === 'ALL' || c.initial_severity === filterSeverity;
    const matchesStatus = filterStatus === 'ALL' || c.status === filterStatus;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
            GxP Complaint Master Repository
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem' }}>
            Full audit log traceability and batch lot search index.
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<Download size={16} />}>
          Export Audit Log (CSV)
        </Button>
      </Box>

      {/* Filter Controls Bar */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            size="small"
            placeholder="Search by Lot #, Product, or ID..."
            value={searchQuery}
            onChange={(e) => dispatch(setFilters({ query: e.target.value }))}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color="#94a3b8" />
                </InputAdornment>
              ),
            }}
            sx={{ flexGrow: 1, minWidth: 260 }}
          />

          <TextField
            select
            size="small"
            value={filterSeverity}
            onChange={(e) => dispatch(setFilters({ severity: e.target.value }))}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="ALL">All Severities</MenuItem>
            <MenuItem value="Critical">Critical</MenuItem>
            <MenuItem value="Major">Major</MenuItem>
            <MenuItem value="Minor">Minor</MenuItem>
          </TextField>

          <TextField
            select
            size="small"
            value={filterStatus}
            onChange={(e) => dispatch(setFilters({ status: e.target.value }))}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="ALL">All Statuses</MenuItem>
            <MenuItem value="Pending Triage">Pending Triage</MenuItem>
            <MenuItem value="Under Investigation">Under Investigation</MenuItem>
            <MenuItem value="CAPA Initiated">CAPA Initiated</MenuItem>
            <MenuItem value="Closed / Archived">Closed / Archived</MenuItem>
          </TextField>
        </Box>
      </Paper>

      {/* Main Data Table */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff', overflow: 'hidden' }}>
        {loadError && (
          <Typography variant="caption" sx={{ display: 'block', p: 1.5, color: '#b45309', bgcolor: '#fffbeb' }}>
            {loadError}
          </Typography>
        )}
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Complaint ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Batch / Lot</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Complaint Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Severity</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && complaints.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={22} />
                  </TableCell>
                </TableRow>
              )}
              {!loading && filteredComplaints.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#94a3b8' }}>
                    No complaints found. Log a new complaint to get started.
                  </TableCell>
                </TableRow>
              )}
              {filteredComplaints.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell sx={{ fontWeight: 700, color: '#2563eb' }}>{c.complaint_number || c.id}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{c.product_name}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{c.batch_number}</TableCell>
                  <TableCell>{c.complaint_date}</TableCell>
                  <TableCell>
                    <StatusChip status={c.initial_severity || 'Minor'} />
                  </TableCell>
                  <TableCell>
                    <StatusChip status={c.status} />
                  </TableCell>
                  <TableCell>
                    <IconButton size="small" color="primary" onClick={() => navigate('/review')}>
                      <Eye size={18} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};
