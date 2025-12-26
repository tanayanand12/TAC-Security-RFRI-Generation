import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { performPostRequest } from '../../services/sendRequet.service';

export const addCredentials = createAsyncThunk(
  'credentials/addCredentials',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await performPostRequest('user/uploadCredentials', credentials);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchCredentials = createAsyncThunk(
  'credentials/fetchCredentials',
  async ({ email, dataSource }, { rejectWithValue }) => {
    if (!email) {
      return rejectWithValue({ message: 'Email is required' });
    }
    if (!dataSource) {
      return rejectWithValue({ message: 'Data source is required' });
    }
    try {
      const response = await performPostRequest('user/fetchCredentials', { email, dataSource });
      return response;
    } catch (error) {
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

export const deleteCredentials = createAsyncThunk(
  'credentials/deleteCredentials',
  async ({ email, dataSource }, { rejectWithValue }) => {
    try {
      const response = await performPostRequest('user/deleteCredentials', { email, dataSource });
      return response;
    } catch (error) {
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

export const fetchBuckets = createAsyncThunk(
  'credentials/fetchBuckets',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await performPostRequest('user/getBuckets', credentials);
      return response;
    } catch (error) {
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

export const fetchSharePointFolders = createAsyncThunk(
  'credentials/fetchSharePointFolders',
  async (payload, { rejectWithValue }) => {
    console.log("fetchSharePointFolders called with payload:", payload);
    try {
      const { siteId, accessToken, refreshToken, userEmail } = payload;
      
      if (!accessToken || !refreshToken || !userEmail || !siteId) {
        throw new Error("Missing required credentials or site information");
      }

      const requestPayload = {
        siteId,
        accessToken,
        refreshToken,
        userEmail,
      };

      console.log("Sending request with payload:", requestPayload);
      const response = await performPostRequest('user/getSharepointFolders', requestPayload);
      return response;
    } catch (error) {
      console.error("Error fetching SharePoint folders:", error);
      return rejectWithValue(error.response ? error.response.data : { message: error.message });
    }
  }
);

const credentialsSlice = createSlice({
  name: 'credentials',
  initialState: {
    credentials: null,
    buckets: [],
    folders: [],
    loading: false,
    error: null,
  },
  reducers: {
    resetBuckets: (state) => {
      state.buckets = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // addCredentials
      .addCase(addCredentials.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addCredentials.fulfilled, (state, action) => {
        state.loading = false;
        state.credentials = action.payload;
        state.error = null;
      })
      .addCase(addCredentials.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.credentials = null;
      })

      // fetchCredentials
      .addCase(fetchCredentials.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCredentials.fulfilled, (state, action) => {
        state.loading = false;
        state.credentials = action.payload;
        state.error = null;
      })
      .addCase(fetchCredentials.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.credentials = null;
      })

      // deleteCredentials
      .addCase(deleteCredentials.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCredentials.fulfilled, (state, action) => {
        state.loading = false;
        state.credentials = action.payload;
        state.error = null;
      })
      .addCase(deleteCredentials.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.credentials = null;
      })

      // fetchBuckets
      .addCase(fetchBuckets.pending, (state) => {
  state.loading = true;
  state.error = null;
})
.addCase(fetchBuckets.fulfilled, (state, action) => {
  state.loading = false;
  state.buckets = action.payload;
})
.addCase(fetchBuckets.rejected, (state, action) => {
  state.loading = false;
  state.error = action.payload;
  state.buckets = [];
})

      // fetchSharePointFolders
      .addCase(fetchSharePointFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSharePointFolders.fulfilled, (state, action) => {
        state.loading = false;
        state.folders = action.payload;
        state.error = null;
      })
      .addCase(fetchSharePointFolders.rejected, (state, action) => {
        state.loading = false;
        state.folders = [];
        state.error = action.payload;
      });
  },
});

export const { resetBuckets } = credentialsSlice.actions;
export default credentialsSlice.reducer;
