import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performPostRequest } from '../../services/sendRequet.service';

export const fetchAllCredentials = createAsyncThunk(
  'superModel/fetchAllCredentials',
  async (email, { rejectWithValue }) => {
    try {
      const response = await performPostRequest('user/fetchAllCredentials', { email });
      return response;
    } catch (error) {
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

const superModelSlice = createSlice({
  name: 'superModel',
  initialState: {
    Allcredentials: {},
    error: null,
    success: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllCredentials.pending, (state) => {
        state.error = null;
        state.success = false;
      })
      .addCase(fetchAllCredentials.fulfilled, (state, action) => {
        state.Allcredentials = action.payload;
        state.error = null;
        state.success = true;
      })
      .addCase(fetchAllCredentials.rejected, (state, action) => {
        state.error = action.payload;
        state.success = false;
      });
  },
});

export default superModelSlice.reducer;
