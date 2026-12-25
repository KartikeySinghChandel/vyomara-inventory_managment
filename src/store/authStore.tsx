import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthSession, PANEL_CONFIGS, PanelRole } from '../types/auth';

const AUTH_STORAGE_KEY = 'vyomara_auth_v1';
const ACCOUNTS_STORAGE_KEY = 'vyomara_accounts_v1';

export interface StoredAccount {
  id: string;
  role: PanelRole;
  displayName: string;
  designation: string;
  email: string;
  password: string;
  authProvider: 'password' | 'gmail';
  createdAt: string;
}

interface PendingOtp {
  email: string;
  role: PanelRole;
  code: string;
  expiresAt: number;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface OtpSendResult extends ActionResult {
  code?: string;
  expiresAt?: number;
}

interface AuthContextValue {
  session: AuthSession | null;
  login: (role: PanelRole, email: string, password: string, remember?: boolean) => ActionResult;
  createAccount: (payload: {
    role: PanelRole;
    displayName: string;
    email: string;
    password: string;
    authProvider?: 'password' | 'gmail';
    remember?: boolean;
  }) => ActionResult;
  requestOtp: (role: PanelRole, email: string) => OtpSendResult;
  verifyOtpAndLogin: (
    role: PanelRole,
    email: string,
    code: string,
    newPassword?: string,
    remember?: boolean
  ) => ActionResult;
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

function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSession(next: AuthSession, remember: boolean) {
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
}

function isGmailAddress(email: string): boolean {
  const e = email.trim().toLowerCase();
  return /^[^\s@]+@(gmail|googlemail)\.com$/.test(e);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(loadSession);
  const [accounts, setAccounts] = useState<StoredAccount[]>(loadAccounts);
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore storage errors
    }
  }, [accounts]);

  useEffect(() => {
    if (!session) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [session]);

  const findAccount = (role: PanelRole, email: string) => {
    const clean = email.trim().toLowerCase();
    const custom = accounts.find(
      (a) => a.role === role && a.email.toLowerCase() === clean
    );
    if (custom) return custom;

    const cfg = PANEL_CONFIGS[role];
    if (clean === cfg.defaultEmail.toLowerCase()) {
      return {
        id: `default-${role}`,
        role,
        displayName: cfg.displayName,
        designation: cfg.designation,
        email: cfg.defaultEmail,
        password: cfg.defaultPassword,
        authProvider: 'password' as const,
        createdAt: '',
      };
    }
    return null;
  };

  const login: AuthContextValue['login'] = (role, email, password, remember = true) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    if (!cleanEmail || !cleanPass) {
      return { ok: false, error: 'Please enter both email address and password.' };
    }

    const account = findAccount(role, cleanEmail);
    if (!account || account.password !== cleanPass) {
      return {
        ok: false,
        error: 'Incorrect email or password. Try again or use "Forgot password? Login with OTP".',
      };
    }

    const next: AuthSession = {
      role,
      email: account.email,
      displayName: account.displayName,
      designation: account.designation,
      loggedInAt: new Date().toISOString(),
    };
    persistSession(next, remember);
    setSession(next);
    return { ok: true };
  };

  const createAccount: AuthContextValue['createAccount'] = ({
    role,
    displayName,
    email,
    password,
    authProvider = 'gmail',
    remember = true,
  }) => {
    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanName) {
      return { ok: false, error: 'Please enter your full name.' };
    }
    if (!isGmailAddress(cleanEmail)) {
      return { ok: false, error: 'Please use a valid Gmail address (ending with @gmail.com).' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }

    const existing = findAccount(role, cleanEmail);
    if (existing) {
      return {
        ok: false,
        error: `An account with ${cleanEmail} already exists for this panel. Please sign in or use OTP login.`,
      };
    }

    const cfg = PANEL_CONFIGS[role];
    const newAccount: StoredAccount = {
      id: `acc-${Date.now().toString(36)}`,
      role,
      displayName: cleanName,
      designation: `${cfg.shortLabel.replace(' Panel', '')} User`,
      email: cleanEmail,
      password: cleanPass,
      authProvider,
      createdAt: new Date().toISOString(),
    };
    setAccounts((prev) => [newAccount, ...prev]);

    const next: AuthSession = {
      role,
      email: cleanEmail,
      displayName: cleanName,
      designation: newAccount.designation,
      loggedInAt: new Date().toISOString(),
    };
    persistSession(next, remember);
    setSession(next);
    return { ok: true };
  };

  const requestOtp: AuthContextValue['requestOtp'] = (role, email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    const account = findAccount(role, cleanEmail);
    if (!account) {
      return {
        ok: false,
        error: 'No account found with this email for this panel. Create an account with Gmail first.',
      };
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 2 * 60 * 1000; // 2 minutes
    setPendingOtp({ email: cleanEmail, role, code, expiresAt });
    return { ok: true, code, expiresAt };
  };

  const verifyOtpAndLogin: AuthContextValue['verifyOtpAndLogin'] = (
    role,
    email,
    code,
    newPassword,
    remember = true
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    if (!pendingOtp || pendingOtp.role !== role || pendingOtp.email !== cleanEmail) {
      return { ok: false, error: 'Please request a new OTP first.' };
    }
    if (Date.now() > pendingOtp.expiresAt) {
      setPendingOtp(null);
      return { ok: false, error: 'This OTP has expired. Please request a new one.' };
    }
    if (cleanCode !== pendingOtp.code) {
      return { ok: false, error: 'Invalid 6-digit OTP code. Please check and try again.' };
    }

    const account = findAccount(role, cleanEmail);
    if (!account) {
      return { ok: false, error: 'Account not found.' };
    }

    // Optionally update password if user provided a new one
    if (newPassword && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      setAccounts((prev) => {
        const exists = prev.some((a) => a.role === role && a.email.toLowerCase() === cleanEmail);
        if (exists) {
          return prev.map((a) =>
            a.role === role && a.email.toLowerCase() === cleanEmail
              ? { ...a, password: newPassword.trim() }
              : a
          );
        }
        return [
          {
            ...account,
            id: `acc-${Date.now().toString(36)}`,
            password: newPassword.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    }

    setPendingOtp(null);
    const next: AuthSession = {
      role,
      email: account.email,
      displayName: account.displayName,
      designation: account.designation,
      loggedInAt: new Date().toISOString(),
    };
    persistSession(next, remember);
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
    <AuthContext.Provider
      value={{
        session,
        login,
        createAccount,
        requestOtp,
        verifyOtpAndLogin,
        logout,
        canAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
