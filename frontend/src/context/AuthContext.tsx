import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, clearTokens, hasAccessToken, saveTokens } from '../api/client';
import { authApi, type AuthResponse, type KuiUser } from '../api/endpoints';

interface AuthContextValue {
  user: KuiUser | null;
  loading: boolean;
  login: (registrationNo: string, password: string) => Promise<void>;
  register: (data: { registration_no: string; first_name: string; last_name: string; email: string; password: string; password_confirmation: string; department_id: number }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyAuthResponse(response: AuthResponse) {
  const access = response.data?.access_token || response.access || response.access_token;
  if (access) saveTokens(access);
  const user = response.data?.user || response.user;
  if (!user) return undefined;
  const details = user as {
    user_id?: number | string;
    first_name?: string;
    last_name?: string;
    display_name?: string | null;
  } & Partial<KuiUser>;
  return {
    id: details.user_id ?? details.id ?? '',
    name: details.display_name || [details.first_name, details.last_name].filter(Boolean).join(' ') || details.name || details.email,
    email: details.email,
    role: details.role || 'Student',
  } as KuiUser;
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
      const response = await authApi.me();
      const profile = response.data.user;
      setUser({
        id: String(profile.user_id ?? profile.id ?? ''),
        name: String(profile.display_name || [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.email || ''),
        email: String(profile.email || ''),
        role: (profile.role as KuiUser['role']) || 'Student',
      });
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
    if (returnedUser) {
      setUser(returnedUser);
    } else {
      const response = await authApi.me();
      const profile = response.data.user;
      setUser({
        id: String(profile.user_id ?? profile.id ?? ''),
        name: String(profile.display_name || [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.email || ''),
        email: String(profile.email || ''),
        role: (profile.role as KuiUser['role']) || 'Student',
      });
    }
  }, []);

  const login = useCallback(async (registrationNo: string, password: string) => {
    await finishAuthentication(await authApi.login(registrationNo, password));
  }, [finishAuthentication]);

  const register = useCallback(async (data: {
    registration_no: string;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    password_confirmation: string;
    department_id: number;
  }) => {
    await authApi.register(data);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Local credentials are cleared even if the server cannot revoke the token.
    } finally {
      clearTokens();
      setUser(null);
    }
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
