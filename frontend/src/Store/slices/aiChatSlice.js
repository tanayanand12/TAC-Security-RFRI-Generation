import { createSlice } from '@reduxjs/toolkit';

const aiChatSlice = createSlice({
  name: 'aiChat',
  initialState: {
    messages: [],
    isTyping: false,
    loading: false,
    error: null,
    sessionId: null
  },
  reducers: {
    sendMessageStart: (state) => {
      state.loading = true;
      state.isTyping = true;
      state.error = null;
    },
    sendMessageSuccess: (state, action) => {
      state.loading = false;
      state.isTyping = false;
      // Don't add messages here since they're already added individually
    },
    sendMessageFailure: (state, action) => {
      state.loading = false;
      state.isTyping = false;
      state.error = action.payload;
      // Add error message to chat
      state.messages.push({
        type: 'error',
        content: action.payload,
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random()
      });
    },
    addUserMessage: (state, action) => {
      state.messages.push({
        type: 'user',
        content: action.payload,
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random()
      });
    },
    addAiMessage: (state, action) => {
      state.messages.push({
        type: 'assistant',
        content: action.payload.content,
        sources: action.payload.sources || [],
        metadata: action.payload.metadata || {},
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random() + 1
      });
    },
    setTyping: (state, action) => {
      state.isTyping = action.payload;
    },
    clearMessages: (state) => {
      state.messages = [];
      state.error = null;
    },
    setSessionId: (state, action) => {
      state.sessionId = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    }
  }
});

export default aiChatSlice;
export const aiChatActions = aiChatSlice.actions;
