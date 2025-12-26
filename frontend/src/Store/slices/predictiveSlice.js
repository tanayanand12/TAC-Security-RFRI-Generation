import { createSlice } from '@reduxjs/toolkit';

const predictiveSlice = createSlice({
  name: 'predictive',
  initialState: {
    primaryEndpoint: '',
    secondaryEndpoint: '',
    similarity: [],
    recommendations: [],
    analysisResults: null,
    loading: false,
    error: null,
    query: '',
    lastAnalysis: null
  },
  reducers: {
    fetchStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess: (state, action) => {
      state.loading = false;
      state.primaryEndpoint = action.payload.Primary_Endpoint || '';
      state.secondaryEndpoint = action.payload.Secondary_Endpoint || '';
      state.similarity = action.payload.Similarity || [];
      state.analysisResults = action.payload;
      state.lastAnalysis = new Date().toISOString();
    },
    fetchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setRecommendations: (state, action) => {
      state.recommendations = action.payload;
    },
    setQuery: (state, action) => {
      state.query = action.payload;
    },
    clearResults: (state) => {
      state.primaryEndpoint = '';
      state.secondaryEndpoint = '';
      state.similarity = [];
      state.analysisResults = null;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    }
  }
});

export default predictiveSlice;
export const predictiveActions = predictiveSlice.actions;
