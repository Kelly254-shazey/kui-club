import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, clearTokens, hasAccessToken, saveTokens } from '../api/client';
import { authApi, type AuthResponse, type KuiUser } from '../api/endpoints';

interface AuthContextValue {
  user: KuiUser | null;
  loading: boolean;
  login: (registrationNo: string, password: string) => Promise<void>;
  register: (data: { registration_no: string; first_name: string; last_name: string; email: string; password: string; password_confirmation: string; department_id: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUser(raw: Record<string, unknown>, department?: unknown, access?: { roles?: Array<{ role_name?: string; role_key?: string }>; permissions?: Array<{ permission_key?: string }> }): KuiUser {
  const fullName = [raw.first_name, raw.last_name].filter(Boolean).join(' ');
  const priorities: KuiUser['role'][] = ['Super Admin', 'Admin', 'Leader', 'Trusted', 'Student', 'Guest'];
  const assignedRoles = access?.roles?.map((role) => (role.role_name || role.role_key || '').toLowerCase().replace(/_/g, ' ')) || [];
  const assignedRole = priorities.find((role) => assignedRoles.includes(role.toLowerCase())) || 'Student';
  return {
    id: (raw.user_id ?? raw.id ?? '') as number | string,
    name: String(fullName || raw.display_name || raw.registration_no || 'KUI student'),
    email: String(raw.email || ''),
    role: assignedRole,
    department: typeof department === 'object' && department !== null && 'department_name' in department ? String(department.department_name) : undefined,
    permissions: access?.permissions?.map((permission) => permission.permission_key || '').filter(Boolean),
  };
}

function findAccessToken(value: unknown, depth = 0): string | undefined {
  if (depth > 5 || typeof value !== 'object' || value === null) return undefined;

  if ('access_token' in value && typeof value.access_token === 'string' && value.access_token.trim()) {
    return value.access_token.trim();
  }

  for (const nested of Object.values(value)) {
    const accessToken = findAccessToken(nested, depth + 1);
    if (accessToken) return accessToken;
  }

  return undefined;
}

function applyAuthResponse(response: AuthResponse): string | undefined {
  const accessToken = findAccessToken(response);
  if (accessToken) saveTokens(accessToken);
  return accessToken;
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
      const profile = await authApi.me();
      const access = await authApi.myAccess();
      setUser(normalizeUser(profile.data.user, profile.data.department, access.data));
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
    const accessToken = applyAuthResponse(response);
    if (!accessToken) throw new Error('The API did not return an access token.');
    const [profile, access] = await Promise.all([authApi.me(), authApi.myAccess()]);
    setUser(normalizeUser(profile.data.user, profile.data.department, access.data));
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
    department_id: string;
  }) => {
    await authApi.register(data);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (hasAccessToken()) await authApi.logout();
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
