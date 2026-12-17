import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TOKEN_STORAGE_KEY } from '../services/apiClient';
import { authService } from '../services/authService';
import type { LoginPayload } from '../types/auth';
import type { RoleName } from '../types/common';
import type { UserProfile } from '../types/user';

interface AuthContextValue {
  user: UserProfile | null;
  role: RoleName | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await authService.me();
      setUser(profile);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('mi-salud-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('mi-salud-unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<UserProfile> => {
    const response = await authService.login(payload);
    localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    setUser(response.user);
    return response.user;
  }, []);

  const logout = useCallback(() => {
    void authService.logout().catch(() => {
      // ignore logout network errors
    });
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      loading,
      login,
      logout,
      refreshUser,
      setUser,
    }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
