import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ALL_MODULES,
  AuthAccount,
  AuthSession,
  DEFAULT_ACCOUNTS,
  DEFAULT_PANELS,
  PanelDefinition,
} from '../types/auth';

const SESSION_KEY = 'vyomara_auth_v2';
const PANELS_KEY = 'vyomara_panels_v2';
const ACCOUNTS_KEY = 'vyomara_accounts_v2';

interface PendingOtp {
  email: string;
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
  panels: PanelDefinition[];
  accounts: AuthAccount[];
  activePanel: PanelDefinition | null;
  login: (email: string, password: string, remember?: boolean) => ActionResult;
  createAccountWithGmail: (payload: {
    displayName: string;
    email: string;
    password: string;
    remember?: boolean;
  }) => ActionResult;
  requestOtp: (email: string) => OtpSendResult;
  verifyOtpAndLogin: (
    email: string,
    code: string,
    newPassword?: string,
    remember?: boolean
  ) => ActionResult;
  logout: () => void;
  canAccess: (pathname: string) => boolean;
  // Admin panel & account management
  createPanel: (payload: {
    name: string;
    shortName: string;
    description: string;
    allowedRoutes: string[];
    accountEmail?: string;
    accountPassword?: string;
    accountDisplayName?: string;
  }) => ActionResult;
  updatePanel: (id: string, patch: Partial<Pick<PanelDefinition, 'name' | 'shortName' | 'description' | 'allowedRoutes'>>) => ActionResult;
  deletePanel: (id: string) => ActionResult;
  createUserAccount: (payload: {
    panelId: string;
    displayName: string;
    designation: string;
    email: string;
    password: string;
  }) => ActionResult;
  updateUserAccount: (
    id: string,
    patch: Partial<Pick<AuthAccount, 'panelId' | 'displayName' | 'designation' | 'password' | 'isActive'>>
  ) => ActionResult;
  deleteUserAccount: (id: string) => ActionResult;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.accountId ? parsed : null;
  } catch {
    return null;
  }
}

function persistSession(next: AuthSession, remember: boolean) {
  try {
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function isGmailAddress(email: string): boolean {
  return /^[^\s@]+@(gmail|googlemail)\.com$/.test(email.trim().toLowerCase());
}

const ACCENT_PALETTES = [
  { bg: 'bg-accent-soft', text: 'text-accent' },
  { bg: 'bg-ok-soft', text: 'text-ok' },
  { bg: 'bg-warn-soft', text: 'text-warn' },
  { bg: 'bg-well', text: 'text-ink-soft' },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [panels, setPanels] = useState<PanelDefinition[]>(() => {
    const loaded = loadJSON<PanelDefinition[]>(PANELS_KEY, DEFAULT_PANELS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : DEFAULT_PANELS;
  });

  const [accounts, setAccounts] = useState<AuthAccount[]>(() => {
    const loaded = loadJSON<AuthAccount[]>(ACCOUNTS_KEY, DEFAULT_ACCOUNTS);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : DEFAULT_ACCOUNTS;
  });

  const [session, setSession] = useState<AuthSession | null>(loadSession);
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PANELS_KEY, JSON.stringify(panels));
    } catch {
      // Ignore
    }
  }, [panels]);

  useEffect(() => {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore
    }
  }, [accounts]);

  useEffect(() => {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [session]);

  const activePanel = session
    ? panels.find((p) => p.id === session.panelId) || null
    : null;

  const makeSession = (account: AuthAccount, panel: PanelDefinition): AuthSession => ({
    accountId: account.id,
    panelId: panel.id,
    panelName: panel.name,
    panelShortName: panel.shortName,
    email: account.email,
    displayName: account.displayName,
    designation: account.designation,
    isAdmin: Boolean(panel.isAdmin),
    trialEndsAt: account.trialEndsAt,
    loggedInAt: new Date().toISOString(),
  });

  const login: AuthContextValue['login'] = (email, password, remember = true) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    if (!cleanEmail || !cleanPass) {
      return { ok: false, error: 'Please enter both email address and password.' };
    }

    const account = accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!account || account.password !== cleanPass) {
      return {
        ok: false,
        error: 'Incorrect email or password. Try again or use "Forgot password? Login with OTP".',
      };
    }
    if (!account.isActive) {
      return {
        ok: false,
        error: 'This account has been deactivated by the Admin.',
      };
    }
    const panel = panels.find((p) => p.id === account.panelId);
    if (!panel) {
      return { ok: false, error: 'No panel is assigned to this account. Contact your Admin.' };
    }

    const next = makeSession(account, panel);
    persistSession(next, remember);
    setSession(next);
    return { ok: true };
  };

  const createAccountWithGmail: AuthContextValue['createAccountWithGmail'] = ({
    displayName,
    email,
    password,
    remember = true,
  }) => {
    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanName) return { ok: false, error: 'Please enter your full name.' };
    if (!isGmailAddress(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid Gmail address (ending with @gmail.com).' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this Gmail already exists. Please sign in.' };
    }

    // Default self-registered Gmail accounts to Billing/Standard panel (Admin can reassign anytime)
    const defaultPanel =
      panels.find((p) => p.id === 'panel-billing') ||
      panels.find((p) => !p.isAdmin) ||
      panels[0];

    const trialEndsAt = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();
    const newAcc: AuthAccount = {
      id: `acc-${Date.now().toString(36)}`,
      panelId: defaultPanel.id,
      displayName: cleanName,
      designation: `${defaultPanel.shortName} User`,
      email: cleanEmail,
      password: cleanPass,
      authProvider: 'gmail',
      isActive: true,
      trialEndsAt,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setAccounts((prev) => [newAcc, ...prev]);
    const next = makeSession(newAcc, defaultPanel);
    persistSession(next, remember);
    setSession(next);
    return { ok: true };
  };

  const requestOtp: AuthContextValue['requestOtp'] = (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    const account = accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!account) {
      return { ok: false, error: 'No account found with this email address.' };
    }
    if (!account.isActive) {
      return { ok: false, error: 'This account has been deactivated by the Admin.' };
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 2 * 60 * 1000;
    setPendingOtp({ email: cleanEmail, code, expiresAt });
    return { ok: true, code, expiresAt };
  };

  const verifyOtpAndLogin: AuthContextValue['verifyOtpAndLogin'] = (
    email,
    code,
    newPassword,
    remember = true
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = code.trim();
    if (!pendingOtp || pendingOtp.email !== cleanEmail) {
      return { ok: false, error: 'Please request a new OTP first.' };
    }
    if (Date.now() > pendingOtp.expiresAt) {
      setPendingOtp(null);
      return { ok: false, error: 'This OTP has expired. Please request a new one.' };
    }
    if (cleanCode !== pendingOtp.code) {
      return { ok: false, error: 'Invalid 6-digit OTP code.' };
    }

    const account = accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    if (!account) return { ok: false, error: 'Account not found.' };
    const panel = panels.find((p) => p.id === account.panelId);
    if (!panel) return { ok: false, error: 'No panel assigned to this account.' };

    if (newPassword && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? { ...a, password: newPassword.trim() } : a))
      );
    }

    setPendingOtp(null);
    const next = makeSession(account, panel);
    persistSession(next, remember);
    setSession(next);
    return { ok: true };
  };

  const logout = () => setSession(null);

  const canAccess = (pathname: string) => {
    if (!session) return false;
    const panel = panels.find((p) => p.id === session.panelId);
    if (!panel) return false;
    if (panel.isAdmin) return true;
    if (pathname === '/' || pathname === '') return panel.allowedRoutes.includes('/');
    return panel.allowedRoutes.some((r) => r !== '/' && pathname.startsWith(r));
  };

  const createPanel: AuthContextValue['createPanel'] = ({
    name,
    shortName,
    description,
    allowedRoutes,
    accountEmail,
    accountPassword,
    accountDisplayName,
  }) => {
    const cleanName = name.trim();
    if (!cleanName) return { ok: false, error: 'Panel name is required.' };
    if (allowedRoutes.length === 0) {
      return { ok: false, error: 'Select at least one module permission for this panel.' };
    }
    const cleanEmail = accountEmail?.trim().toLowerCase() || '';
    const cleanPass = accountPassword?.trim() || '';
    if (cleanEmail) {
      if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'That login email is already in use by another account.' };
      }
      if (cleanPass.length < 6) {
        return { ok: false, error: 'Panel login password must be at least 6 characters.' };
      }
    }

    const id = `panel-${Date.now().toString(36)}`;
    const palette = ACCENT_PALETTES[panels.length % ACCENT_PALETTES.length];
    const newPanel: PanelDefinition = {
      id,
      name: cleanName,
      shortName: (shortName.trim() || cleanName.split(' ')[0]).slice(0, 14),
      description: description.trim() || 'Custom role panel created by Admin',
      allowedRoutes,
      isBuiltIn: false,
      accentBg: palette.bg,
      accentText: palette.text,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setPanels((prev) => [...prev, newPanel]);

    if (cleanEmail && cleanPass) {
      const newAcc: AuthAccount = {
        id: `acc-${Date.now().toString(36)}`,
        panelId: id,
        displayName: accountDisplayName?.trim() || `${newPanel.shortName} User`,
        designation: cleanName,
        email: cleanEmail,
        password: cleanPass,
        authProvider: 'password',
        isActive: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setAccounts((prev) => [newAcc, ...prev]);
    }
    return { ok: true };
  };

  const updatePanel: AuthContextValue['updatePanel'] = (id, patch) => {
    const target = panels.find((p) => p.id === id);
    if (!target) return { ok: false, error: 'Panel not found.' };

    let nextRoutes = patch.allowedRoutes ?? target.allowedRoutes;
    // Never lock Admin out of Panels & Access or Settings
    if (target.isAdmin) {
      nextRoutes = ALL_MODULES.map((m) => m.path);
    }

    setPanels((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch, allowedRoutes: nextRoutes } : p))
    );
    return { ok: true };
  };

  const deletePanel: AuthContextValue['deletePanel'] = (id) => {
    const target = panels.find((p) => p.id === id);
    if (!target) return { ok: false, error: 'Panel not found.' };
    if (target.isAdmin) return { ok: false, error: 'Admin Panel cannot be deleted.' };
    if (accounts.some((a) => a.panelId === id)) {
      return {
        ok: false,
        error: 'Reassign or delete accounts linked to this panel before deleting it.',
      };
    }
    setPanels((prev) => prev.filter((p) => p.id !== id));
    return { ok: true };
  };

  const createUserAccount: AuthContextValue['createUserAccount'] = ({
    panelId,
    displayName,
    designation,
    email,
    password,
  }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    if (!displayName.trim() || !cleanEmail) {
      return { ok: false, error: 'Name and email are required.' };
    }
    if (cleanPass.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    setAccounts((prev) => [
      {
        id: `acc-${Date.now().toString(36)}`,
        panelId,
        displayName: displayName.trim(),
        designation: designation.trim() || 'Team Member',
        email: cleanEmail,
        password: cleanPass,
        authProvider: isGmailAddress(cleanEmail) ? 'gmail' : 'password',
        isActive: true,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const updateUserAccount: AuthContextValue['updateUserAccount'] = (id, patch) => {
    setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    return { ok: true };
  };

  const deleteUserAccount: AuthContextValue['deleteUserAccount'] = (id) => {
    if (session?.accountId === id) {
      return { ok: false, error: 'You cannot delete the account currently signed in.' };
    }
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    return { ok: true };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        panels,
        accounts,
        activePanel,
        login,
        createAccountWithGmail,
        requestOtp,
        verifyOtpAndLogin,
        logout,
        canAccess,
        createPanel,
        updatePanel,
        deletePanel,
        createUserAccount,
        updateUserAccount,
        deleteUserAccount,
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
