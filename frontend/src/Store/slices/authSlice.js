import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAuthenticated: false,
    user: null,
    token: null,
    loading: false,
    error: null,
    isSigningUp: false,
    signupError: null
  },
  reducers: {
    // Login actions
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    
    // Signup actions
    signupStart: (state) => {
      state.isSigningUp = true;
      state.signupError = null;
      state.loading = true;
    },
    signupSuccess: (state, action) => {
      state.isSigningUp = false;
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.signupError = null;
    },
    signupFailure: (state, action) => {
      state.isSigningUp = false;
      state.loading = false;
      state.signupError = action.payload;
    },
    
    // Social auth actions (can be used for both login and signup)
    socialAuthStart: (state) => {
      state.loading = true;
      state.error = null;
      state.signupError = null;
    },
    socialAuthSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
      state.signupError = null;
    },
    socialAuthFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
      state.signupError = action.payload;
    },
    
    // Clear errors
    clearErrors: (state) => {
      state.error = null;
      state.signupError = null;
    },
    
    // Logout
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      state.error = null;
      state.signupError = null;
      state.loading = false;
      state.isSigningUp = false;
      // Clear localStorage
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    },
    
    // Hydrate from localStorage
    hydrateAuth: (state, action) => {
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
    }
  }
});

export default authSlice;
export const authActions = authSlice.actions;