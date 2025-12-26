import { createSlice } from '@reduxjs/toolkit';

const ipSlice = createSlice({
  name: 'ip',
  initialState: {
    disclosures: [],
    portfolio: [],
    commercializationData: null,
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
    addDisclosure: (state, action) => {
      state.disclosures.unshift(action.payload);
    },
    updateDisclosure: (state, action) => {
      const index = state.disclosures.findIndex(d => d.id === action.payload.id);
      if (index !== -1) {
        state.disclosures[index] = action.payload;
      }
    }
  }
});

export default ipSlice;
export const ipActions = ipSlice.actions;
