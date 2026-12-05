import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, clearTokens, hasAccessToken, saveTokens } from '../api/client';
import { authApi, type AuthResponse, type KuiUser } from '../api/endpoints';

interface AuthContextValue {
  user: KuiUser | null;
  loading: boolean;
  login: (registrationNumber: string, password: string) => Promise<void>;
  register: (data: { name: string; first_name: string; second_name: string; registration_number: string; email: string; password: string; department: string }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyAuthResponse(response: AuthResponse) {
  const access = response.access || response.access_token;
  const refresh = response.refresh || response.refresh_token;
  if (access) saveTokens(access, refresh);
  return response.user;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<KuiUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!hasAccessToken()) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      setUser(await authApi.me());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearTokens();
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser().catch(() => setUser(null));
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('kui:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('kui:unauthorized', handleUnauthorized);
  }, []);

  const finishAuthentication = useCallback(async (response: AuthResponse) => {
    const returnedUser = applyAuthResponse(response);
    if (!hasAccessToken()) throw new Error('The API did not return an access token.');
    setUser(returnedUser || await authApi.me());
  }, []);

  const login = useCallback(async (registrationNumber: string, password: string) => {
    await finishAuthentication(await authApi.login(registrationNumber, password));
  }, [finishAuthentication]);

  const register = useCallback(async (data: {
    name: string;
    first_name: string;
    second_name: string;
    registration_number: string;
    email: string;
    password: string;
    department: string;
  }) => {
    const response = await authApi.register(data);
    if (response.access || response.access_token) {
      await finishAuthentication(response);
      return;
    }
    await login(data.registration_number, data.password);
  }, [finishAuthentication, login]);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
