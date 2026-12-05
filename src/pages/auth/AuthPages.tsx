import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';
import { MOCK_ACCOUNTS } from '@/data/mockUsers';

export const LoginPage: React.FC = () => {
  const { login, loginAsDemo, loginWithGoogleMock } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.user.role === 'ADMIN') navigate('/admin');
    else navigate(redirectTo && redirectTo !== '/' && !redirectTo.startsWith('/admin') ? redirectTo : '/profile');
  };

  const handleDemoSignIn = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    const user = await loginAsDemo(demoEmail);
    setLoading(false);
    if (!user) {
      setError('Unable to sign in with demo account.');
      return;
    }
    if (user.role === 'ADMIN') navigate('/admin');
    else navigate(redirectTo && redirectTo !== '/' && !redirectTo.startsWith('/admin') ? redirectTo : '/profile');
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-start lg:py-16">
      {/* Login Form */}
      <div className="flex-1 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-cinematic">
        <div className="flex items-center gap-3">
          <img
            src="/nova-streams-logo.jpg"
            alt="NOVA Streams Logo"
            className="h-10 w-10 rounded-xl border border-[var(--primary)]/45 object-cover"
          />
          <span className="font-heading text-2xl font-bold text-[var(--text-heading)]">
            Sign in to NOVA Streams
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Access your private passes, Smart Seat preferences, and NOVA Streams account.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--primary-hover)] bg-[var(--primary-hover)]/25 px-3.5 py-2.5 text-[13px] text-[var(--primary-hover)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-10 text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-heading)]"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-[13px]">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-medium text-[var(--primary)] hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[13px] text-[var(--text-muted)]/70">
          <div className="h-px flex-1 bg-[var(--border)]" />
          <span>OR</span>
          <div className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          size="lg"
          onClick={async () => {
            await loginWithGoogleMock();
            navigate(redirectTo && redirectTo !== '/' && !redirectTo.startsWith('/admin') ? redirectTo : '/profile');
          }}
        >
          Continue with Google (Demo OAuth)
        </Button>

        <p className="mt-6 text-center text-[13px] text-[var(--text-muted)]">
          New to NOVA Streams?{' '}
          <Link to="/register" className="font-semibold text-[var(--primary)] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Demo Accounts Panel */}
      <div className="w-full rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:w-88">
        <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">
          <Shield className="h-4 w-4" /> Role-Based Demo Access
        </div>
        <p className="mt-2 text-[13px] text-[var(--text-muted)]">
          Use one-click sign-in to explore Customer (USER) and Administrator (ADMIN) dashboards (password:{' '}
          <code className="text-[var(--text-heading)]">Password@123</code>).
        </p>

        <div className="mt-4 space-y-3">
          {MOCK_ACCOUNTS.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--text-heading)]">{acc.label}</span>
                <span className="rounded-full border border-[var(--primary)]/40 bg-[var(--primary)]/15 px-2 py-0.5 text-[13px] font-semibold text-[var(--primary)]">
                  {acc.role}
                </span>
              </div>
              <p className="mt-1 font-mono text-[13px] text-[var(--text-muted)]">{acc.email}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2.5 w-full"
                onClick={() => handleDemoSignIn(acc.email)}
              >
                Sign in as {acc.role}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const cityId = 'bukhara';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setError('Please enter a valid mobile number (e.g. +998 90 123 45 67).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    setLoading(true);
    const res = await register({ name, email, phone, password, cityId });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/profile');
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-cinematic">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-heading)]">
          Create Your NOVA Streams Membership
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Save your preferred cinemas, smart seat profiles, and digital QR passes.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--primary-hover)] bg-[var(--primary-hover)]/25 px-3.5 py-2.5 text-[13px] text-[var(--primary-hover)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">Full Name</label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Timur Karimov"
                required
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  required
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
              Location
            </label>
            <div className="flex h-11 w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-3 text-sm text-[var(--text-heading)]">
              <span>Bukhara, Uzbekistan</span>
              <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                UZS
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  required
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 pr-9 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-heading)]"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--primary)]">
                Confirm Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                required
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-[var(--text-muted)]">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 accent-[var(--primary)]"
            />
            <span>
              I accept the{' '}
              <Link to="/info/terms" className="text-[var(--primary)] underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/info/privacy" className="text-[var(--primary)] underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Creating Membership...
              </>
            ) : (
              'Create Account'
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-[13px] text-[var(--text-muted)]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[var(--primary)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-cinematic">
        <h1 className="font-heading text-2xl font-bold text-[var(--text-heading)]">Reset Password</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Enter your NOVA Streams email to receive a simulated password reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-4 text-[13px] text-[var(--success)]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" /> Reset Link Dispatched (Demo)
            </div>
            <p className="mt-1 text-[var(--text-heading)]/85">
              If an account exists for <span className="text-[var(--primary)]">{email}</span>, a reset
              instruction has been simulated. Demo accounts continue using{' '}
              <code className="text-[var(--primary)]">Password@123</code>.
            </p>
            <Link to="/login" className="mt-4 inline-block">
              <Button size="sm">Return to Login</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-heading)] focus:border-[var(--primary)] focus:outline-none"
            />
            <Button type="submit" className="w-full" size="lg">
              Send Reset Link
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-heading)]">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
