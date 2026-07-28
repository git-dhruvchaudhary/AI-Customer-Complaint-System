import React from 'react';
import { Box, Typography, Card, CardContent, Chip, Button } from '@mui/material';
import { GitCompare, ExternalLink } from 'lucide-react';
import { useSelector } from 'react-redux';

export const SimilarComplaintsList = () => {
  const { similarComplaints } = useSelector((state) => state.ai);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <GitCompare size={18} color="#2563eb" />
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a' }}>
          Historical Similar Complaints ({similarComplaints.length})
        </Typography>
      </Box>
      <Typography variant="caption" sx={{ color: '#64748b' }}>
        Identified via vector embeddings matching batch lot or complaint failure modes.
      </Typography>

      {similarComplaints.map((item) => (
        <Card key={item.id} variant="outlined" sx={{ borderRadius: 2, bgcolor: '#ffffff' }}>
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
              <Typography variant="subtitle2" sx={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b' }}>
                {item.title}
              </Typography>
              <Chip label={`Similarity ${item.similarity}`} size="small" sx={{ bgcolor: '#eff6ff', color: '#2563eb', fontWeight: 700, fontSize: '0.65rem' }} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                {item.id} • {item.date}
              </Typography>
              <Button size="small" endIcon={<ExternalLink size={12} />} sx={{ fontSize: '0.7rem', p: 0 }}>
                View Audit
              </Button>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
};
