import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, getToken, setToken } from './api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sl-user') || 'null'); } catch { return null; }
  });
  const [ready, setReady] = useState(!getToken());

  const save = useCallback((data) => {
    if (data?.token) setToken(data.token);
    if (data?.user) {
      setUser(data.user);
      localStorage.setItem('sl-user', JSON.stringify(data.user));
    }
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
    localStorage.removeItem('sl-user');
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api('/api/auth/me')
      .then((d) => save(d))
      .catch(() => logout())
      .finally(() => setReady(true));
  }, [save, logout]);

  const value = useMemo(() => ({
    user, ready, logout,
    signup: async (form) => save(await api('/api/auth/signup', { method: 'POST', body: form })),
    login: async (form) => save(await api('/api/auth/login', { method: 'POST', body: form })),
    googleLogin: async (idToken, lang) => save(await api('/api/auth/google', { method: 'POST', body: { idToken, lang } })),
    facebookLogin: async (accessToken, lang) => save(await api('/api/auth/facebook', { method: 'POST', body: { accessToken, lang } })),
    updateProfile: async (patch) => save(await api('/api/auth/me', { method: 'PATCH', body: patch })),
  }), [user, ready, logout, save]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function ProtectedRoute({ children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
