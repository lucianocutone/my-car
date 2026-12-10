import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import {
  UNAUTHORIZED_EVENT,
  clearSession,
  getTokenExpiry,
  isTokenExpired,
  loadSession,
  saveSession,
} from '../services/tokenStorage';
import type { AuthSession } from '../types';

interface AuthContextValue {
  session: AuthSession | null;
  sessionExpired: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function initialSession(): AuthSession | null {
  const stored = loadSession();
  if (stored && isTokenExpired(stored.data.token)) {
    clearSession();
    return null;
  }
  return stored;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(initialSession);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const next = await authService.login(username, password);
    saveSession(next);
    setSessionExpired(false);
    setSession(next);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setSessionExpired(true);
      setSession(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  useEffect(() => {
    if (!session) return undefined;
    const expiry = getTokenExpiry(session.data.token);
    if (expiry === null) return undefined;
    const timer = window.setTimeout(
      () => {
        clearSession();
        setSessionExpired(true);
        setSession(null);
      },
      Math.min(Math.max(expiry - Date.now(), 0), 2 ** 31 - 1),
    );
    return () => window.clearTimeout(timer);
  }, [session]);

  const value = useMemo(
    () => ({ session, sessionExpired, login, logout }),
    [session, sessionExpired, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
