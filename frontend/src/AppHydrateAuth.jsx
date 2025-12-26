import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { authActions } from './Store/slices/authSlice';
import App from './App';

const AppHydrateAuth = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Hydrate Redux auth state from localStorage globally (for all pages)
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    if (savedUser && savedToken) {
      dispatch(authActions.loginSuccess({ user: JSON.parse(savedUser), token: savedToken }));
    }
  }, [dispatch]);

  return <App />;
}

export default AppHydrateAuth;
