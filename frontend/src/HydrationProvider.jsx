import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { authActions } from './Store/slices/authSlice';

const HydrationContext = createContext(false);

export const useHydrated = () => useContext(HydrationContext);

const HydrationProvider = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    // Hydrate Redux auth state from localStorage globally (for all pages)
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    if (savedUser && savedToken) {
      dispatch(authActions.loginSuccess({ user: JSON.parse(savedUser), token: savedToken }));
    }
    setHydrated(true);
  }, [dispatch]);

  return (
    <HydrationContext.Provider value={hydrated}>
      {children}
    </HydrationContext.Provider>
  );
};

export default HydrationProvider;
