import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, AUTH_TOKEN_KEY } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
    setSessionError('');
  }, []);

  const saveSession = useCallback(({ token, user: nextUser }) => {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setUser(nextUser);
    setSessionError('');
  }, []);

  const retrySession = useCallback(async () => {
    setLoading(true);
    setSessionError('');
    try {
      const restoredUser = await authApi.getProfile();
      setUser(restoredUser);
    } catch (error) {
      if (error.response?.status === 401) {
        clearSession();
      } else {
        setSessionError(error.response?.data?.message || 'Unable to reach the server. Try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    const handleExpiredSession = () => clearSession();
    const handleStorageChange = (event) => {
      if (event.key !== AUTH_TOKEN_KEY) return;
      if (!event.newValue) {
        clearSession();
      } else {
        setUser(null);
        retrySession();
      }
    };
    window.addEventListener('lifeos:auth-expired', handleExpiredSession);
    window.addEventListener('storage', handleStorageChange);
    if (localStorage.getItem(AUTH_TOKEN_KEY)) {
      retrySession();
    } else {
      setLoading(false);
    }
    return () => {
      window.removeEventListener('lifeos:auth-expired', handleExpiredSession);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [clearSession, retrySession]);

  const login = useCallback(
    async (credentials) => {
      const session = await authApi.login(credentials);
      saveSession(session);
    },
    [saveSession]
  );

  const register = useCallback(
    async (details) => {
      const session = await authApi.register(details);
      saveSession(session);
    },
    [saveSession]
  );

  const updateProfile = useCallback(async (details) => {
    const updatedUser = await authApi.updateProfile(details);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      login,
      register,
      logout: clearSession,
      updateProfile,
      retrySession,
    }),
    [user, loading, sessionError, login, register, clearSession, updateProfile, retrySession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
