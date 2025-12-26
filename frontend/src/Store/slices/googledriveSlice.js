import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performPostRequest } from '../../services/sendRequet.service';

export const initiateGoogleDriveAuth = createAsyncThunk(
  'googledrive/initiateAuth',
  async (email, { rejectWithValue }) => {
    try {
      const sendData = { email };
      const response = await performPostRequest('user/auth/googledrive', sendData);
      console.log('Google Drive connect API response:', response);
      // Safely extract a valid redirect URL
      const url = (response && typeof response === 'object') ? response.url : response;
      if (typeof url === 'string' && url.startsWith('http')) {
        window.location.href = url;
        return { connected: true };
      } else {
        console.error('Invalid or missing Google Drive auth redirect URL:', response);
        return rejectWithValue('Failed to initiate authentication: Invalid or missing redirect URL');
      }
    } catch (error) {
      return rejectWithValue(error.message || 'Auth failed');
    }
  }
);

const googledriveSlice = createSlice({
  name: 'googledrive',
  initialState: {
    connected: false,
    loading: false,
    error: null,
  },
  reducers: {
    disconnect(state) {
      state.connected = false;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(initiateGoogleDriveAuth.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initiateGoogleDriveAuth.fulfilled, (state) => {
        state.connected = true;
        state.loading = false;
      })
      .addCase(initiateGoogleDriveAuth.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Auth failed';
      });
  }
});

export const { disconnect } = googledriveSlice.actions;
export default googledriveSlice.reducer;
