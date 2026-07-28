import React from 'react';
import {
  Box,
  Typography,
  Chip,
  Paper,
  TextField,
  IconButton,
  Avatar,
  CircularProgress,
} from '@mui/material';
import { Sparkles, Send, Bot } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { setInputPrompt, addMessage, setTyping } from '../../redux/chatSlice';
import { sendQAChatMessage } from '../../services/aiService';
import { FileUploader } from '../complaint/FileUploader';

import { populateFormValues, updateFormField } from '../../redux/complaintSlice';

export const QAChatAssistant = () => {
  const dispatch = useDispatch();
  const { messages, isTyping, inputPrompt } = useSelector((state) => state.chat);
  const { formValues } = useSelector((state) => state.complaint);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputPrompt.trim()) return;

    const userMsg = inputPrompt;
    dispatch(setInputPrompt(''));

    // Append user message
    dispatch(
      addMessage({
        id: `msg-${Date.now()}`,
        sender: 'user',
        text: userMsg,
        timestamp: 'Just now',
      })
    );

    dispatch(setTyping(true));

    // Send query & current formValues to AI service
    const response = await sendQAChatMessage(userMsg, formValues);

    // AI Chat updates the form fields in Redux IMMEDIATELY
    if (response.updated_fields && Object.keys(response.updated_fields).length > 0) {
      Object.entries(response.updated_fields).forEach(([field, value]) => {
        dispatch(updateFormField({ field, value, isHumanOverride: false }));
      });
    }

    dispatch(setTyping(false));
    dispatch(
      addMessage({
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: response.reply,
        timestamp: 'Just now',
      })
    );
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: '1px solid #e2e8f0',
        bgcolor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
      }}
    >
      {/* Assistant Header with BETA pill matching Screenshot */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Sparkles size={20} color="#2563eb" />
          <Typography variant="h6" sx={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
            AI Complaint Intake Assistant
          </Typography>
        </Box>
        <Chip
          label="BETA"
          size="small"
          sx={{
            height: 18,
            fontSize: '0.65rem',
            fontWeight: 800,
            bgcolor: '#eff6ff',
            color: '#2563eb',
            border: '1px solid #bfdbfe',
          }}
        />
      </Box>

      {/* File Upload Section */}
      <FileUploader />

      {/* AI Messages Container */}
      <Box
        sx={{
          flexGrow: 1,
          minHeight: 380,
          maxHeight: 'calc(100vh - 320px)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          py: 1,
          px: 0.5,
        }}
      >
        {messages.map((msg) => (
          <Box
            key={msg.id}
            sx={{
              display: 'flex',
              gap: 1.2,
              alignItems: 'flex-start',
              flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row',
            }}
          >
            {msg.sender === 'assistant' ? (
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  bgcolor: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                }}
              >
                <Bot size={18} />
              </Avatar>
            ) : (
              <Avatar
                sx={{
                  width: 32,
                  height: 32,
                  bgcolor: '#0f766e',
                  color: '#ffffff',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                QA
              </Avatar>
            )}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 2.5,
                maxWidth: '85%',
                bgcolor: msg.sender === 'user' ? '#2563eb' : '#f0fdf4',
                color: msg.sender === 'user' ? '#ffffff' : '#166534',
                border: msg.sender === 'assistant' ? '1px solid #bbf7d0' : 'none',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              }}
            >
              <Typography variant="body2" sx={{ fontSize: '0.82rem', lineHeight: 1.45 }}>
                {msg.text}
              </Typography>
            </Box>
          </Box>
        ))}

        {isTyping && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#64748b', pl: 1 }}>
            <CircularProgress size={14} />
            <Typography variant="caption">AI Analyst thinking...</Typography>
          </Box>
        )}
      </Box>

      {/* Chat Input Field matching Screenshot */}
      <Box component="form" onSubmit={handleSendMessage} sx={{ mt: 'auto' }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Ask me anything about this complaint..."
          value={inputPrompt}
          onChange={(e) => dispatch(setInputPrompt(e.target.value))}
          InputProps={{
            endAdornment: (
              <IconButton type="submit" size="small" sx={{ bgcolor: '#2563eb', color: '#ffffff', '&:hover': { bgcolor: '#1d4ed8' }, p: 0.8 }}>
                <Send size={16} />
              </IconButton>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '10px',
              backgroundColor: '#f8fafc',
            },
          }}
        />
        <Typography
          variant="caption"
          sx={{ display: 'block', textAlign: 'center', color: '#94a3b8', fontSize: '0.68rem', mt: 1 }}
        >
          AI responses may contain errors. Please verify information.
        </Typography>
      </Box>
    </Paper>
  );
};
