import { createSlice } from '@reduxjs/toolkit';

const protocolSlice = createSlice({
  name: 'protocol',
  initialState: {
    analysisResults: null,
    recommendations: [],
    similarTrials: [],
    inclusionExclusionData: null,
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
      state.analysisResults = action.payload;
    },
    analyzeFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setRecommendations: (state, action) => {
      state.recommendations = action.payload;
    },
    setSimilarTrials: (state, action) => {
      state.similarTrials = action.payload;
    },
    fetchInclusionExclusionStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchInclusionExclusionSuccess: (state, action) => {
      state.loading = false;
      state.inclusionExclusionData = action.payload;
    },
    fetchInclusionExclusionFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    clearInclusionExclusionData: (state) => {
      state.inclusionExclusionData = null;
    }
  }
});

export default protocolSlice;
export const protocolActions = protocolSlice.actions;
