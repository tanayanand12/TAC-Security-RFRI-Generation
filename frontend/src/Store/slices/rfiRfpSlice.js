// rfiRfpSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  queueData: [],
  selectedRfi: null,
  analysisResults: null,
  loading: false,
  error: null,
  filters: {
    searchQuery: '',
    status: 'All Status',
    priority: 'All Priority',
    type: 'All Types'
  }
};

const rfiRfpSlice = createSlice({
  name: 'rfiRfp',
  initialState,
  reducers: {
    // Fetch actions
    fetchStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess: (state, action) => {
      state.loading = false;
      state.queueData = action.payload;
      state.error = null;
    },
    fetchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Select RFI
    selectRfi: (state, action) => {
      state.selectedRfi = action.payload;
    },

    // Clear selected RFI
    clearSelectedRfi: (state) => {
      state.selectedRfi = null;
    },

    // Analysis actions
    analyzeStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    analyzeSuccess: (state, action) => {
      state.loading = false;
      state.analysisResults = action.payload;
      state.error = null;
    },
    analyzeFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },

    // Update filters
    updateFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },

    // Reset filters
    resetFilters: (state) => {
      state.filters = initialState.filters;
    },

    // Clear error
    clearError: (state) => {
      state.error = null;
    }
  }
});

export const rfiRfpActions = rfiRfpSlice.actions;
export default rfiRfpSlice.reducer;