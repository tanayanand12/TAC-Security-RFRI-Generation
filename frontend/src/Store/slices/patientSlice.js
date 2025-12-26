import { createSlice } from '@reduxjs/toolkit';

const patientSlice = createSlice({
  name: 'patient',
  initialState: {
    currentPatient: null,
    vitals: [],
    alerts: [],
    recommendations: [],
    loading: false,
    error: null
  },
  reducers: {
    setCurrentPatient: (state, action) => {
      state.currentPatient = action.payload;
    },
    updateVitals: (state, action) => {
      state.vitals = action.payload;
    },
    addAlert: (state, action) => {
      state.alerts.unshift(action.payload);
    },
    setRecommendations: (state, action) => {
      state.recommendations = action.payload;
    },
    fetchStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchSuccess: (state) => {
      state.loading = false;
    },
    fetchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    }
  }
});

export default patientSlice;
export const patientActions = patientSlice.actions;
