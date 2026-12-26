import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../store/authStore';

type AuthMode = 'signin' | 'otp';

/* Single clean unified login page — automatically routes the user to their assigned panel */
export const LoginPage: React.FC = () => {
  const { login, requestOtp, verifyOtpAndLogin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Sign in state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);

  // OTP state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [previewOtp, setPreviewOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);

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
    const res = login(email, password, remember);
    if (!res.ok) {
      setError(res.error || 'Sign in failed.');
      return;
    }
    navigate('/');
  };

  const handleSendOtp = (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    const res = requestOtp(otpEmail);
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
    const res = verifyOtpAndLogin(otpEmail, otpInput, newPassword, remember);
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
      {/* Left Brand Column — Zero panel/role leaks */}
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
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight">
            Sign in to your workspace
          </h1>
          <p className="text-[14px] text-white/70 leading-relaxed max-w-md">
            Enter your account credentials to open your assigned Vyomara Inventory workspace automatically with role-based permissions.
          </p>

          <ul className="space-y-2.5 pt-2">
            {[
              'Real-time multi-godown stock tracking',
              'GST billing, invoices & WhatsApp share',
              'Batches, expiry (FEFO), barcodes & BOM',
              'Role-based access managed by your Admin',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-[13px] text-white/85">
                <CheckCircle2 className="w-4 h-4 text-[#4E9BFF] shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative pt-6 border-t border-white/10 text-[11.5px] text-white/50">
          © 2026 Vyomara Technologies Pvt. Ltd.
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink transition"
          >
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <span className="text-[11.5px] font-mono text-muted">Vyomara ERP</span>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-8">
          <div className="v-card p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-[20px] font-semibold text-ink tracking-tight">
                {mode === 'signin' ? 'Welcome back' : 'Login with OTP'}
              </h2>
              <p className="text-[12.5px] text-muted mt-1">
                {mode === 'signin'
                  ? 'Enter your email and password to open your account'
                  : 'Verify your registered email with a 6-digit code'}
              </p>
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

            {/* SIGN IN */}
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
                      autoFocus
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
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD / OTP LOGIN */}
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
        </div>

        <p className="text-center text-[11.5px] text-muted">
          Vyomara Technologies Pvt. Ltd. · Protected Role-Based Session
        </p>
      </div>
    </div>
  );
};
