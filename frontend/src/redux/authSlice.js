import { createSlice } from '@reduxjs/toolkit';

const initialUser = {
  id: 'usr-101',
  name: 'Dr. Sarah Jenkins',
  email: 's.jenkins@pharmaqms.com',
  role: 'QA_ANALYST', // QA_ANALYST | QA_MANAGER | REGULATORY_OFFICER
  department: 'API & FDF Quality Assurance',
  avatar: 'https://images.unsplash.com/photo-1594824813566-82823d2b0700?w=150',
};

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAuthenticated: true,
    user: initialUser,
    token: 'mock-jwt-token-pharma-v2-2026',
    loading: false,
    error: null,
  },
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
    },
    switchRole: (state, action) => {
      if (state.user) {
        state.user.role = action.payload;
      }
    },
  },
});

export const { loginStart, loginSuccess, loginFailure, logout, switchRole } = authSlice.actions;
export default authSlice.reducer;
