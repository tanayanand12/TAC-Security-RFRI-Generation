import { createSlice } from '@reduxjs/toolkit';

const researchSlice = createSlice({
  name: 'research',
  initialState: {
    searchResults: [],
    predicateDevices: [],
    loading: false,
    error: null,
    searchProgress: 0
  },
  reducers: {
    searchStart: (state) => {
      state.loading = true;
      state.error = null;
      state.searchProgress = 0;
    },
    searchProgress: (state, action) => {
      state.searchProgress = action.payload;
    },
    searchSuccess: (state, action) => {
      state.loading = false;
      state.searchResults = action.payload;
      state.searchProgress = 100;
    },
    searchFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setPredicateDevices: (state, action) => {
      state.predicateDevices = action.payload;
    }
  }
});

export default researchSlice;
export const researchActions = researchSlice.actions;
