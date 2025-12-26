import { createSlice } from '@reduxjs/toolkit';

const videoSlice = createSlice({
  name: 'video',
  initialState: {
    jobs: [],
    currentJob: null,
    models: [],
    loading: false,
    error: null,
    uploadProgress: 0
  },
  reducers: {
    generateStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    generateSuccess: (state, action) => {
      state.loading = false;
      state.currentJob = action.payload;
      if (!state.jobs.find(job => job.id === action.payload.id)) {
        state.jobs.unshift(action.payload);
      }
    },
    generateFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateJobStatus: (state, action) => {
      const { jobId, status } = action.payload;
      const job = state.jobs.find(j => j.id === jobId);
      if (job) {
        job.status = status;
      }
      if (state.currentJob && state.currentJob.id === jobId) {
        state.currentJob = { ...state.currentJob, ...action.payload };
      }
    },
    setJobs: (state, action) => {
      state.jobs = action.payload;
    },
    setModels: (state, action) => {
      state.models = action.payload;
    },
    removeJob: (state, action) => {
      state.jobs = state.jobs.filter(job => job.id !== action.payload);
    },
    setUploadProgress: (state, action) => {
      state.uploadProgress = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    }
  }
});

export default videoSlice;
export const videoActions = videoSlice.actions;
