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
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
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

type AuthMode = 'signin' | 'signup' | 'otp';

/* Clean Google "G" mark SVG for the Gmail signup button */
const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

/* Unified portal page letting the user choose which panel to sign into */
export const LoginPortalPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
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
              Each workspace has its own dedicated login page, Gmail account registration, and OTP recovery.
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
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${panel.accentBg} ${panel.accentText}`}
                      >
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
                        <span
                          key={h}
                          className="text-[11px] font-medium text-ink-soft bg-paper border border-line rounded-md px-2 py-0.5"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-line">
                    <span className="text-[12px] text-muted">{panel.tagline}</span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent shrink-0">
                      Open Login{' '}
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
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

/* Dedicated login, Gmail signup, and OTP login page for a specific panel */
export const PanelLoginPage: React.FC<{ role: PanelRole }> = ({ role }) => {
  const cfg = PANEL_CONFIGS[role];
  const Icon = PANEL_ICONS[role];
  const { login, createAccount, requestOtp, verifyOtpAndLogin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Sign-in state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);

  // Create account (Gmail) state
  const [fullName, setFullName] = useState('');
  const [signupGmail, setSignupGmail] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');

  // OTP state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [previewOtp, setPreviewOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    setMode('signin');
    setEmail('');
    setPassword('');
    setError('');
    setInfo('');
    setOtpSent(false);
    setOtpInput('');
    setPreviewOtp('');
    setNewPassword('');
    setSecondsLeft(0);
  }, [role]);

  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [otpSent, secondsLeft]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setInfo('');
    if (next === 'otp' && email && !otpEmail) {
      setOtpEmail(email);
    }
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(role, email, password, remember);
    if (!res.ok) {
      setError(res.error || 'Sign in failed.');
      return;
    }
    navigate('/');
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (signupPass !== signupConfirm) {
      setError('Passwords do not match.');
      return;
    }
    const res = createAccount({
      role,
      displayName: fullName,
      email: signupGmail,
      password: signupPass,
      authProvider: 'gmail',
      remember,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create account.');
      return;
    }
    navigate('/');
  };

  const handleSendOtp = (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    const res = requestOtp(role, otpEmail);
    if (!res.ok) {
      setError(res.error || 'Could not send OTP.');
      return;
    }
    setOtpSent(true);
    setOtpInput('');
    setPreviewOtp(res.code || '');
    setSecondsLeft(120);
    setInfo(`A 6-digit verification OTP has been generated for ${otpEmail.trim().toLowerCase()}.`);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = verifyOtpAndLogin(role, otpEmail, otpInput, newPassword, remember);
    if (!res.ok) {
      setError(res.error || 'OTP verification failed.');
      return;
    }
    navigate('/');
  };

  const formatTimer = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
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
          <h1 className="text-[30px] font-semibold leading-tight tracking-tight">{cfg.label}</h1>
          <p className="text-[14px] text-white/70 leading-relaxed max-w-md">{cfg.description}</p>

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

      {/* Right Auth Form Column */}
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

        <div className="w-full max-w-[430px] mx-auto my-8">
          <div className="v-card p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${cfg.accentBg} ${cfg.accentText}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[18px] font-semibold text-ink leading-tight">
                  {mode === 'signin'
                    ? `${cfg.shortLabel} Login`
                    : mode === 'signup'
                    ? `Create ${cfg.shortLabel} Account`
                    : 'Login with OTP'}
                </h2>
                <p className="text-[12px] text-muted mt-0.5">
                  {mode === 'signin'
                    ? cfg.tagline
                    : mode === 'signup'
                    ? 'Register using your Gmail address'
                    : 'Verify your email with a 6-digit one-time password'}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-danger-soft text-danger text-[12.5px] px-3.5 py-2.5 border border-danger/20 leading-snug">
                {error}
              </div>
            )}

            {info && (
              <div className="mb-4 rounded-lg bg-accent-soft text-accent-strong text-[12.5px] px-3.5 py-2.5 border border-accent/20 leading-snug">
                {info}
              </div>
            )}

            {/* SIGN IN MODE */}
            {mode === 'signin' && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="v-label">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="v-input pl-9"
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="v-label mb-0">Password</label>
                    <button
                      type="button"
                      onClick={() => switchMode('otp')}
                      className="text-[12px] font-medium text-accent hover:text-accent-strong"
                    >
                      Forgot password? Login with OTP
                    </button>
                  </div>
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

                <label className="inline-flex items-center gap-2 text-[12.5px] text-ink-soft cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-line-strong text-accent focus:ring-accent"
                  />
                  Keep me signed in
                </label>

                <button type="submit" className="v-btn-primary w-full py-2.5 text-[13.5px]">
                  Sign In to {cfg.shortLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="relative my-2 flex items-center">
                  <div className="flex-1 border-t border-line" />
                  <span className="px-3 text-[11px] uppercase tracking-wider text-muted">or</span>
                  <div className="flex-1 border-t border-line" />
                </div>

                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="v-btn-secondary w-full py-2.5 text-[13px]"
                >
                  <GoogleMark />
                  Create account with Gmail
                </button>
              </form>
            )}

            {/* CREATE ACCOUNT (GMAIL) MODE */}
            {mode === 'signup' && (
              <form onSubmit={handleCreateAccount} className="space-y-3.5">
                <div>
                  <label className="v-label">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="v-input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="v-label">Gmail Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={signupGmail}
                      onChange={(e) => setSignupGmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="v-input pl-9"
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div>
                  <label className="v-label">Create Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={signupPass}
                      onChange={(e) => setSignupPass(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="v-input pl-9 pr-10"
                      autoComplete="new-password"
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

                <div>
                  <label className="v-label">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={signupConfirm}
                      onChange={(e) => setSignupConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="v-input pl-9"
                      autoComplete="new-password"
                    />
                  </div>
                </div>

                <button type="submit" className="v-btn-primary w-full py-2.5 text-[13.5px] mt-1">
                  <UserPlus className="w-4 h-4" />
                  Create {cfg.shortLabel} Account
                </button>

                <p className="text-center text-[12.5px] text-muted pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-medium text-accent hover:text-accent-strong"
                  >
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {/* FORGOT PASSWORD / OTP LOGIN MODE */}
            {mode === 'otp' && (
              <div className="space-y-4">
                {!otpSent ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label className="v-label">Registered Email / Gmail</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          value={otpEmail}
                          onChange={(e) => setOtpEmail(e.target.value)}
                          placeholder="Enter your registered email"
                          className="v-input pl-9"
                        />
                      </div>
                    </div>

                    <button type="submit" className="v-btn-accent w-full py-2.5 text-[13.5px]">
                      <KeyRound className="w-4 h-4" />
                      Send 6-Digit OTP
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                    {previewOtp && (
                      <div className="rounded-lg bg-ok-soft border border-ok/25 px-3.5 py-2.5 text-[12px] text-ok flex items-center justify-between gap-2">
                        <span>
                          Verification OTP:{' '}
                          <strong className="font-mono text-[13.5px] tracking-widest">
                            {previewOtp}
                          </strong>
                        </span>
                        <span className="font-mono text-[11px]">
                          {secondsLeft > 0 ? formatTimer(secondsLeft) : 'Expired'}
                        </span>
                      </div>
                    )}

                    <div>
                      <label className="v-label">Enter 6-Digit OTP</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="v-input font-mono text-center text-[18px] tracking-[0.45em]"
                      />
                    </div>

                    <div>
                      <label className="v-label">
                        Set New Password <span className="text-muted font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Leave blank to just sign in"
                          className="v-input pl-9 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((s) => !s)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button type="submit" className="v-btn-primary w-full py-2.5 text-[13.5px]">
                      Verify OTP & Sign In
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <div className="flex items-center justify-between text-[12px] text-muted pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setInfo('');
                          setPreviewOtp('');
                        }}
                        className="hover:text-ink"
                      >
                        Change email
                      </button>
                      <button
                        type="button"
                        disabled={secondsLeft > 90}
                        onClick={() => handleSendOtp()}
                        className="inline-flex items-center gap-1 font-medium text-accent hover:text-accent-strong disabled:opacity-40"
                      >
                        <RefreshCw className="w-3 h-3" /> Resend OTP
                      </button>
                    </div>
                  </form>
                )}

                <p className="text-center text-[12.5px] text-muted pt-2 border-t border-line">
                  Remembered your password?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="font-medium text-accent hover:text-accent-strong"
                  >
                    Back to Sign in
                  </button>
                </p>
              </div>
            )}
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
