import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  TextField,
  MenuItem,
  InputAdornment,
  Chip,
} from '@mui/material';
import {
  FileText,
  AlertTriangle,
  Search,
  Plus,
  ShieldAlert,
  Flame,
  Activity,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setComplaints } from '../redux/complaintSlice';
import { fetchComplaints } from '../services/complaintService';
import { StatusChip } from '../components/common/StatusChip';

export const Dashboard = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { complaints } = useSelector((state) => state.complaint);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState('ALL');
  const [filterRisk, setFilterRisk] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  useEffect(() => {
    const loadComplaints = async () => {
      try {
        const data = await fetchComplaints();
        dispatch(setComplaints(data || []));
      } catch (err) {
        console.error('Failed to fetch complaints:', err);
      }
    };
    loadComplaints();
  }, [dispatch]);

  // Calculate real DB metrics
  const metrics = useMemo(() => {
    const total = complaints.length;
    const high = complaints.filter((c) => String(c.priority || '').toLowerCase() === 'high').length;
    const med = complaints.filter((c) => String(c.priority || '').toLowerCase() === 'medium').length;
    const low = complaints.filter((c) => String(c.priority || '').toLowerCase() === 'low').length;

    const critical = complaints.filter((c) => String(c.initial_severity || '').toLowerCase() === 'critical').length;
    const major = complaints.filter((c) => String(c.initial_severity || '').toLowerCase() === 'major').length;
    const minor = complaints.filter((c) => String(c.initial_severity || '').toLowerCase() === 'minor').length;

    return { total, high, med, low, critical, major, minor };
  }, [complaints]);

  // Filter complaints list
  const filteredComplaints = useMemo(() => {
    return complaints.filter((c) => {
      // Search text match across Customer, Product, Batch
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        String(c.customer_name || '').toLowerCase().includes(query) ||
        String(c.product_name || '').toLowerCase().includes(query) ||
        String(c.batch_number || '').toLowerCase().includes(query) ||
        String(c.complaint_number || '').toLowerCase().includes(query);

      // Priority match
      const matchesPriority =
        filterPriority === 'ALL' || String(c.priority || '').toLowerCase() === filterPriority.toLowerCase();

      // Risk/Severity match
      const matchesRisk =
        filterRisk === 'ALL' || String(c.initial_severity || '').toLowerCase() === filterRisk.toLowerCase();

      // Type match
      const matchesType =
        filterType === 'ALL' || String(c.complaint_type || '').toLowerCase() === filterType.toLowerCase();

      return matchesSearch && matchesPriority && matchesRisk && matchesType;
    });
  }, [complaints, searchQuery, filterPriority, filterRisk, filterType]);

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Top Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
            Pharmaceutical Customer Complaint Dashboard
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.82rem' }}>
            Real database metrics, AI generated summaries, and GxP complaint records.
          </Typography>
        </Box>
        <Button
          variant="contained"
          onClick={() => navigate('/intake')}
          startIcon={<Plus size={18} />}
          sx={{ bgcolor: '#2563eb', '&:hover': { bgcolor: '#1d4ed8' }, borderRadius: 2 }}
        >
          Log New Complaint
        </Button>
      </Box>

      {/* TOP SECTION: 7 REAL DATABASE METRICS */}
      <Grid container spacing={2} sx={{ mb: 3.5 }}>
        {/* Metric 1: Total Complaints */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  TOTAL COMPLAINTS
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#eff6ff', color: '#2563eb' }}>
                  <FileText size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
                {metrics.total}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 2: High Priority */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  HIGH PRIORITY
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#fef2f2', color: '#dc2626' }}>
                  <Flame size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#dc2626' }}>
                {metrics.high}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 3: Medium Priority */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  MEDIUM PRIORITY
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#fffbeb', color: '#d97706' }}>
                  <Activity size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#d97706' }}>
                {metrics.med}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 4: Low Priority */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  LOW PRIORITY
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#f0fdf4', color: '#16a34a' }}>
                  <CheckCircle2 size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#16a34a' }}>
                {metrics.low}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 5: Critical Risk */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  CRITICAL RISK
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#fef2f2', color: '#991b1b' }}>
                  <ShieldAlert size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#991b1b' }}>
                {metrics.critical}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 6: Major Risk */}
        <Grid item xs={12} sm={6} md={1.71}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  MAJOR RISK
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#ffedd5', color: '#c2410c' }}>
                  <AlertTriangle size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#c2410c' }}>
                {metrics.major}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Metric 7: Minor Risk */}
        <Grid item xs={12} sm={6} md={1.74}>
          <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#ffffff' }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.65rem' }}>
                  MINOR RISK
                </Typography>
                <Box sx={{ p: 0.8, borderRadius: 1.5, bgcolor: '#f1f5f9', color: '#475569' }}>
                  <Layers size={16} />
                </Box>
              </Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#475569' }}>
                {metrics.minor}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* SEARCH AND FILTERS BAR */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search Input */}
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Customer, Product, or Batch..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} color="#94a3b8" />
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>

          {/* Priority Filter */}
          <Grid item xs={12} sm={4} md={2.6}>
            <TextField
              select
              fullWidth
              size="small"
              label="Priority Filter"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            >
              <MenuItem value="ALL">All Priorities</MenuItem>
              <MenuItem value="High">High</MenuItem>
              <MenuItem value="Medium">Medium</MenuItem>
              <MenuItem value="Low">Low</MenuItem>
            </TextField>
          </Grid>

          {/* Risk / Severity Filter */}
          <Grid item xs={12} sm={4} md={2.7}>
            <TextField
              select
              fullWidth
              size="small"
              label="Risk / Severity Filter"
              value={filterRisk}
              onChange={(e) => setFilterRisk(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            >
              <MenuItem value="ALL">All Risk Levels</MenuItem>
              <MenuItem value="Critical">Critical</MenuItem>
              <MenuItem value="Major">Major</MenuItem>
              <MenuItem value="Minor">Minor</MenuItem>
            </TextField>
          </Grid>

          {/* Complaint Type Filter */}
          <Grid item xs={12} sm={4} md={2.7}>
            <TextField
              select
              fullWidth
              size="small"
              label="Complaint Type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            >
              <MenuItem value="ALL">All Complaint Types</MenuItem>
              <MenuItem value="Packaging Defect">Packaging Defect</MenuItem>
              <MenuItem value="Dissolution Failure">Dissolution Failure</MenuItem>
              <MenuItem value="Labeling Error">Labeling Error</MenuItem>
              <MenuItem value="Contamination">Contamination</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* COMPLAINTS LIST TABLE */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff', overflow: 'hidden' }}>
        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.05rem', color: '#0f172a' }}>
              Database Complaint Records ({filteredComplaints.length})
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b' }}>
              Showing real complaints stored in system database with AI generated summaries.
            </Typography>
          </Box>
        </Box>

        <TableContainer>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Complaint ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Customer Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Priority</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Risk / Severity</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Complaint Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Date Logged</TableCell>
                <TableCell sx={{ fontWeight: 700, minWidth: 260 }}>AI Generated Summary</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredComplaints.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
                      No complaints found matching current filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredComplaints.map((c) => (
                  <TableRow key={c.id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#2563eb' }}>
                      {c.complaint_number || String(c.id).slice(0, 8)}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{c.customer_name || 'N/A'}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {c.product_name || 'N/A'}
                      {c.batch_number && (
                        <Typography variant="caption" sx={{ display: 'block', color: '#64748b' }}>
                          Batch: {c.batch_number}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={c.priority || 'Medium'}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.7rem',
                          bgcolor: String(c.priority).toLowerCase() === 'high' ? '#fef2f2' : '#eff6ff',
                          color: String(c.priority).toLowerCase() === 'high' ? '#dc2626' : '#2563eb',
                          border: `1px solid ${String(c.priority).toLowerCase() === 'high' ? '#fecaca' : '#bfdbfe'}`,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusChip status={c.initial_severity || 'Major'} />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{c.complaint_type || 'Packaging Defect'}</TableCell>
                    <TableCell sx={{ color: '#64748b', fontSize: '0.8rem' }}>
                      {c.created_at ? new Date(c.created_at).toLocaleDateString() : c.complaint_date || 'Today'}
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.8rem', color: '#334155', fontStyle: 'italic' }}>
                      {c.ai_summary || `${c.customer_name || 'Customer'} reported ${c.detailed_description ? c.detailed_description.slice(0, 60) + '...' : 'issue'}. Classified as ${c.initial_severity || 'Major'} Risk.`}
                    </TableCell>
                    <TableCell>
                      <StatusChip status={c.status || 'Pending Triage'} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};
