import { createSlice } from '@reduxjs/toolkit';

const initialMessages = [
  {
    id: 'msg-1',
    sender: 'assistant',
    text: 'Upload a complaint document or paste text above. I will automatically extract the details and populate the form for you.',
    timestamp: 'Just now',
  },
];

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: initialMessages,
    isTyping: false,
    inputPrompt: '',
  },
  reducers: {
    setInputPrompt: (state, action) => {
      state.inputPrompt = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setTyping: (state, action) => {
      state.isTyping = action.payload;
    },
    clearChat: (state) => {
      state.messages = initialMessages;
    },
  },
});

export const { setInputPrompt, addMessage, setTyping, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
