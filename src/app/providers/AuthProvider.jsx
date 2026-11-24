import { useState, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import { STORAGE_KEYS, ROUTES } from '../../app/config/appConfig';

function getStoredToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

function getStoredUser() {
  const stored = localStorage.getItem(STORAGE_KEYS.USER);
  return stored ? JSON.parse(stored) : null;
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());

  const login = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem(STORAGE_KEYS.TOKEN, newToken);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    window.location.href = ROUTES.LOGIN;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
  }, []);

  const isAuthenticated = !!token && !!user;
  const hasRole = useCallback((role) => {
    if (!user) return false;
    return user.role === role || (user.roles || []).includes(role);
  }, [user]);

  const hasPermission = useCallback((permission) => {
    if (!user) return false;
    return (user.permissions || []).includes(permission);
  }, [user]);

  const isAdmin = useCallback(() => {
    return hasRole('administrator') || hasRole('super_administrator');
  }, [hasRole]);

  const value = {
    user,
    token,
    isAuthenticated,
    loading: false,
    ready: true,
    login,
    logout,
    updateUser,
    hasRole,
    hasPermission,
    isAdmin,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}