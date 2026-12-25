import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthSession, PANEL_CONFIGS, PanelRole } from '../types/auth';

const AUTH_STORAGE_KEY = 'vyomara_auth_v1';

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  login: (role: PanelRole, email: string, password: string, remember?: boolean) => LoginResult;
  logout: () => void;
  canAccess: (pathname: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadSession(): AuthSession | null {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || !parsed.role || !PANEL_CONFIGS[parsed.role]) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(loadSession);

  useEffect(() => {
    if (!session) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [session]);

  const login: AuthContextValue['login'] = (role, email, password, remember = true) => {
    const cfg = PANEL_CONFIGS[role];
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      return { ok: false, error: 'Please enter both email address and password.' };
    }

    if (cleanEmail !== cfg.defaultEmail.toLowerCase() || cleanPass !== cfg.defaultPassword) {
      return {
        ok: false,
        error: `Invalid credentials for ${cfg.shortLabel}. Use the demo credentials below or check your email/password.`,
      };
    }

    const next: AuthSession = {
      role,
      email: cfg.defaultEmail,
      displayName: cfg.displayName,
      designation: cfg.designation,
      loggedInAt: new Date().toISOString(),
    };

    try {
      if (remember) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      } else {
        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    setSession(next);
    return { ok: true };
  };

  const logout = () => {
    setSession(null);
  };

  const canAccess = (pathname: string) => {
    if (!session) return false;
    const cfg = PANEL_CONFIGS[session.role];
    if (pathname === '/' || pathname === '') return true;
    return cfg.allowedRoutes.some((r) => r !== '/' && pathname.startsWith(r));
  };

  return (
    <AuthContext.Provider value={{ session, login, logout, canAccess }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
