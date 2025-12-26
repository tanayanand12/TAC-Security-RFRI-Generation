import { createSlice } from '@reduxjs/toolkit';

const endpointSlice = createSlice({
  name: 'endpoint',
  initialState: {
    analyticsResults: null,
    comparisonData: null,
    benchmarkData: null,
    benchmarkAnalysis: null,
    loading: false,
    error: null
  },
  reducers: {
    analyzeStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    analyzeSuccess: (state, action) => {
      state.loading = false;
      state.analyticsResults = action.payload;
    },
    analyzeFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setComparisonData: (state, action) => {
      state.comparisonData = action.payload;
    },
    setBenchmarkData: (state, action) => {
      state.benchmarkData = action.payload;
    },
    setBenchmarkAnalysis: (state, action) => {
      state.benchmarkAnalysis = action.payload;
      state.loading = false;
      state.error = null;
    },
    clearBenchmarkData: (state) => {
      state.benchmarkAnalysis = null;
      state.error = null;
    }
  }
});

export default endpointSlice;
export const endpointActions = endpointSlice.actions;