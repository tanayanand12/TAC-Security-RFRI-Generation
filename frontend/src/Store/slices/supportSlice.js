import { createSlice } from '@reduxjs/toolkit';

const supportSlice = createSlice({
  name: 'support',
  initialState: {
    trainingModules: [],
    supportTickets: [],
    chatMessages: [],
    loading: false,
    error: null
  },
  reducers: {
    fetchStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess: (state, action) => {
      state.loading = false;
      Object.assign(state, action.payload);
    },
    fetchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    addChatMessage: (state, action) => {
      state.chatMessages.push(action.payload);
    },
    updateTicket: (state, action) => {
      const index = state.supportTickets.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.supportTickets[index] = action.payload;
      }
    }
  }
});

export default supportSlice;
export const supportActions = supportSlice.actions;
