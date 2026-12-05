import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getAuthToken, setAuthToken, removeAuthToken } from '../api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await apiFetch('/api/auth/me');
      if (data.user && ['admin', 'staff'].includes(data.user.role)) {
        setAdmin(data.user);
      } else {
        removeAuthToken();
        setAdmin(null);
      }
    } catch (err) {
      console.error('Failed to verify token:', err);
      removeAuthToken();
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleLogout = () => setAdmin(null);
    window.addEventListener('auth:logout', handleLogout);
    return () => window.removeEventListener('auth:logout', handleLogout);
  }, [checkAuth]);

  const login = async (email, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (!data.user || !['admin', 'staff'].includes(data.user.role)) {
      throw new Error('Access denied. Console staff or administrator privileges required.');
    }

    setAuthToken(data.token);
    setAdmin(data.user);
    return data;
  };

  const logout = () => {
    removeAuthToken();
    setAdmin(null);
  };

  const hasPermission = useCallback(
    (perm) => {
      if (!admin) return false;
      if (admin.role === 'admin') return true;
      const perms = Array.isArray(admin.accessPermissions) ? admin.accessPermissions : [];
      return perms.includes('ALL') || perms.includes(perm);
    },
    [admin]
  );

  return (
    <AuthContext.Provider
      value={{ admin, loading, login, logout, hasPermission, refreshAuth: checkAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
