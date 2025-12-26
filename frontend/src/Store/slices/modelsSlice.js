import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performPostRequest } from '../../services/sendRequet.service';


// Async thunks
export const fetchModelsByEmail = createAsyncThunk(
  'models/fetchModelsByEmail',
  async (email, { rejectWithValue }) => {
    try {
      const data = await performPostRequest(`user/getmodel`, { email });
      return data;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to fetch models');
    }
  }
);

export const updateDatasetStatus = createAsyncThunk(
  'models/updateDatasetStatus',
  async (selectedModelId, { rejectWithValue }) => {
    try {
      const response = await performPostRequest('user/markModelToBeRetrained', { selectedModelId });
      return { selectedModelId, status: response?.newStatus };
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update dataset status');
    }
  }
);

export const deleteModel = createAsyncThunk(
  'models/deleteModel',
  async (selectedModelId, { rejectWithValue }) => {
    try {
      await performPostRequest('user/deleteModel', { selectedModelId });
      return selectedModelId;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete model');
    }
  }
);

const modelsSlice = createSlice({
  name: 'models',
  initialState: {
    userModels: [],
    selectedModelID: null,
    loading: false,
    error: null
  },
  reducers: {
    setSelectedModel: (state, action) => {
      state.selectedModelID = action.payload;
    },
    clearModels: (state) => {
      state.userModels = [];
      state.selectedModelID = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchModelsByEmail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchModelsByEmail.fulfilled, (state, action) => {
        state.loading = false;
        let arr = [];
        if (Array.isArray(action.payload)) arr = action.payload;
        else if (Array.isArray(action.payload?.models)) arr = action.payload.models;
        else if (Array.isArray(action.payload?.data)) arr = action.payload.data;
        else arr = [];
        state.userModels = arr;
      })
      .addCase(fetchModelsByEmail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(deleteModel.fulfilled, (state, action) => {
        state.userModels = state.userModels.filter(model => model.dataset !== action.payload);
      })
      .addCase(updateDatasetStatus.fulfilled, (state, action) => {
        // Optionally update model status here if available, for now do nothing
      });
  },
});

export const { setSelectedModel, clearModels } = modelsSlice.actions;
export default modelsSlice;

