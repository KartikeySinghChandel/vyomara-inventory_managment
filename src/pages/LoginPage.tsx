import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  Factory,
  KeyRound,
  Lock,
  Mail,
  Receipt,
  ShieldCheck,
  Warehouse,
} from 'lucide-react';
import { PANEL_CONFIGS, PANEL_LIST, PanelRole } from '../types/auth';
import { useAuth } from '../store/authStore';

const PANEL_ICONS: Record<PanelRole, React.ComponentType<{ className?: string }>> = {
  admin: ShieldCheck,
  godown: Warehouse,
  billing: Receipt,
  manufacturing: Factory,
};

/* Unified portal page letting the user choose which panel to sign into */
export const LoginPortalPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
      {/* Top strip */}
      <header className="h-14 bg-surface border-b border-line px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
            <Boxes className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[14px] font-semibold text-ink leading-tight">Vyomara Inventory</div>
            <div className="text-[11px] text-muted leading-tight">Vyomara ERP Suite</div>
          </div>
        </div>
        <span className="text-[11.5px] font-mono text-muted hidden sm:inline">
          Select Panel to Sign In
        </span>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-8">
            <span className="v-badge-accent mb-3">Role-Based Access Control</span>
            <h1 className="text-[26px] sm:text-[30px] font-semibold text-ink tracking-tight">
              Choose Your Vyomara Panel
            </h1>
            <p className="text-[14px] text-muted mt-2 max-w-xl mx-auto">
              Each workspace has its own dedicated login page and permissions tailored to your team’s role.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PANEL_LIST.map((panel) => {
              const Icon = PANEL_ICONS[panel.role];
              return (
                <Link
                  key={panel.role}
                  to={panel.loginPath}
                  className="v-card p-5 hover:border-accent/60 hover:shadow-pop transition-all duration-150 group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${panel.accentBg} ${panel.accentText}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-mono text-muted bg-well px-2 py-0.5 rounded-md">
                        {panel.loginPath}
                      </span>
                    </div>

                    <h2 className="text-[16px] font-semibold text-ink mt-4 group-hover:text-accent transition-colors">
                      {panel.label}
                    </h2>
                    <p className="text-[12.5px] text-muted mt-1 leading-relaxed">
                      {panel.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3.5">
                      {panel.highlights.map((h) => (
                        <span key={h} className="text-[11px] font-medium text-ink-soft bg-paper border border-line rounded-md px-2 py-0.5">
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-line">
                    <span className="text-[11.5px] font-mono text-muted truncate pr-2">
                      {panel.defaultEmail}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent shrink-0">
                      Sign In <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <p className="text-center text-[11.5px] text-muted mt-8">
            © 2026 Vyomara Technologies Pvt. Ltd. · Unified with Vyomara IntelliCRM Design System
          </p>
        </div>
      </main>
    </div>
  );
};

/* Dedicated login page for a specific panel role */
export const PanelLoginPage: React.FC<{ role: PanelRole }> = ({ role }) => {
  const cfg = PANEL_CONFIGS[role];
  const Icon = PANEL_ICONS[role];
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setEmail('');
    setPassword('');
    setError('');
  }, [role]);

  const fillDemo = () => {
    setEmail(cfg.defaultEmail);
    setPassword(cfg.defaultPassword);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(role, email, password, remember);
    if (!res.ok) {
      setError(res.error || 'Sign in failed.');
      return;
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-paper grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand / Panel Context Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-primary text-white p-10 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center text-white">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">Vyomara Inventory</div>
            <div className="text-[11.5px] text-white/60 leading-tight">Vyomara ERP Suite</div>
          </div>
        </div>

        <div className="relative space-y-5 my-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-medium">
            <Icon className="w-3.5 h-3.5 text-white" />
            {cfg.shortLabel}
          </div>
          <h1 className="text-[30px] font-semibold leading-tight tracking-tight">
            {cfg.label}
          </h1>
          <p className="text-[14px] text-white/70 leading-relaxed max-w-md">
            {cfg.description}
          </p>

          <ul className="space-y-2.5 pt-2">
            {cfg.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-[13px] text-white/85">
                <CheckCircle2 className="w-4 h-4 text-[#4E9BFF] shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative pt-6 border-t border-white/10">
          <p className="text-[11.5px] text-white/50">Switch to another panel login</p>
          <div className="flex flex-wrap gap-2 mt-2.5">
            {PANEL_LIST.filter((p) => p.role !== role).map((other) => (
              <Link
                key={other.role}
                to={other.loginPath}
                className="text-[11.5px] px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white/85 transition"
              >
                {other.shortLabel}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Right Login Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" /> All Panels
          </Link>
          <span className="text-[11px] font-mono text-muted">{cfg.loginPath}</span>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-8">
          <div className="v-card p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${cfg.accentBg} ${cfg.accentText}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[18px] font-semibold text-ink leading-tight">
                  {cfg.shortLabel} Login
                </h2>
                <p className="text-[12px] text-muted mt-0.5">{cfg.tagline}</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-danger-soft text-danger text-[12.5px] px-3.5 py-2.5 border border-danger/20 leading-snug">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="v-label">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={cfg.defaultEmail}
                    className="v-input pl-9"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="v-label">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="v-input pl-9 pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[12.5px]">
                <label className="inline-flex items-center gap-2 text-ink-soft cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-line-strong text-accent focus:ring-accent"
                  />
                  Keep me signed in
                </label>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="inline-flex items-center gap-1 text-accent hover:text-accent-strong font-medium"
                >
                  <KeyRound className="w-3.5 h-3.5" /> Auto-fill demo
                </button>
              </div>

              <button type="submit" className="v-btn-primary w-full py-2.5 text-[13.5px]">
                Sign In to {cfg.shortLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Demo Credentials Box */}
            <div className="mt-5 pt-4 border-t border-line">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Demo Credentials
                </span>
                <button
                  type="button"
                  onClick={fillDemo}
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  Use these
                </button>
              </div>
              <div className="rounded-lg bg-paper border border-line px-3 py-2 font-mono text-[11.5px] text-ink-soft space-y-0.5">
                <div>
                  <span className="text-muted">Email:</span> {cfg.defaultEmail}
                </div>
                <div>
                  <span className="text-muted">Pass: </span> {cfg.defaultPassword}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile panel switcher */}
          <div className="lg:hidden mt-4 flex flex-wrap justify-center gap-1.5">
            {PANEL_LIST.map((p) => (
              <Link
                key={p.role}
                to={p.loginPath}
                className={`text-[11.5px] px-2.5 py-1 rounded-md border transition ${
                  p.role === role
                    ? 'bg-accent-soft text-accent border-accent/30 font-medium'
                    : 'bg-surface text-muted border-line hover:text-ink'
                }`}
              >
                {p.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        <p className="text-center text-[11.5px] text-muted">
          Vyomara Technologies Pvt. Ltd. · Protected Role-Based Session
        </p>
      </div>
    </div>
  );
};
