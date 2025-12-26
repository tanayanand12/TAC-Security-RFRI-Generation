import { createSlice } from '@reduxjs/toolkit';

const trialSlice = createSlice({
  name: 'trial',
  initialState: {
    sites: [],
    enrollmentData: [],
    alerts: [],
    monitoringData: null,
    loading: false,
    error: null
  },
  reducers: {
    fetchDataStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchDataSuccess: (state, action) => {
      state.loading = false;
      Object.assign(state, action.payload);
    },
    fetchDataFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateSites: (state, action) => {
      state.sites = action.payload;
    },
    addAlert: (state, action) => {
      state.alerts.unshift(action.payload);
    }
  }
});

export default trialSlice;
export const trialActions = trialSlice.actions;
