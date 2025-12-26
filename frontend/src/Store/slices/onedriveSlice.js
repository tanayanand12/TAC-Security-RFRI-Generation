import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performPostRequest } from '../../services/sendRequet.service';

export const initiateOneDriveAuth = createAsyncThunk(
  'onedrive/initiateAuth',
  async (email, { rejectWithValue }) => {
    try {
      const sendData = { email };
      const response = await performPostRequest('user/auth/onedrive', sendData);
      console.log('OneDrive connect API response:', response);
      // Safely extract a valid redirect URL
      const url = (response && typeof response === 'object') ? response.url : response;
      if (typeof url === 'string' && url.startsWith('http')) {
        window.location.href = url;
        return { connected: true };
      } else {
        console.error('Invalid or missing OneDrive auth redirect URL:', response);
        return rejectWithValue('Failed to initiate authentication: Invalid or missing redirect URL');
      }
    } catch (error) {
      return rejectWithValue(error.message || 'Auth failed');
    }
  }
);

const onedriveSlice = createSlice({
  name: 'onedrive',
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
      .addCase(initiateOneDriveAuth.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initiateOneDriveAuth.fulfilled, (state) => {
        state.connected = true;
        state.loading = false;
      })
      .addCase(initiateOneDriveAuth.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Auth failed';
      });
  }
});

export const { disconnect } = onedriveSlice.actions;
export default onedriveSlice.reducer;
