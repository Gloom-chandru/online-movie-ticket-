import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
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
    await new Promise((r) => setTimeout(r, 450));
    const res = login(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.user.role === 'ADMIN') navigate('/admin');
    else if (res.user.role === 'THEATRE_PARTNER') navigate('/partner');
    else navigate(redirectTo);
  };

  const handleDemoSignIn = (demoEmail: string) => {
    const user = loginAsDemo(demoEmail);
    if (!user) return;
    if (user.role === 'ADMIN') navigate('/admin');
    else if (user.role === 'THEATRE_PARTNER') navigate('/partner');
    else navigate(redirectTo);
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-12 sm:px-6 lg:flex-row lg:items-start lg:py-16">
      {/* Login Form */}
      <div className="flex-1 rounded-3xl border border-white/10 bg-[#111114] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E11D48] text-white">
            <Film className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-bold text-white">Sign in to CineBook</span>
        </div>
        <p className="mt-2 text-sm text-[#A1A1AA]">
          Access your tickets, Smart Seat preferences, or partner portal.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#F87171]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] pl-10 pr-3 text-sm text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] pl-10 pr-10 text-sm text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#A1A1AA]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#E11D48]"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-medium text-[#FB7185] hover:underline">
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

        <div className="my-5 flex items-center gap-3 text-xs text-[#71717A]">
          <div className="h-px flex-1 bg-white/10" />
          <span>OR</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          size="lg"
          onClick={() => {
            loginWithGoogleMock();
            navigate(redirectTo);
          }}
        >
          Continue with Google (Demo OAuth)
        </Button>

        <p className="mt-6 text-center text-xs text-[#A1A1AA]">
          New to CineBook?{' '}
          <Link to="/register" className="font-semibold text-[#E11D48] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Demo Accounts Panel */}
      <div className="w-full rounded-3xl border border-white/10 bg-[#111114] p-6 lg:w-88">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
          <Shield className="h-4 w-4" /> Role-Based Demo Accounts
        </div>
        <p className="mt-1.5 text-xs text-[#A1A1AA]">
          Use one-click sign-in to test Moviegoer, Admin, and Theatre Partner portals (password:{' '}
          <code className="text-white">Password@123</code>).
        </p>

        <div className="mt-4 space-y-3">
          {MOCK_ACCOUNTS.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-white/10 bg-[#18181F] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">{acc.label}</span>
                <span className="rounded-full bg-[#E11D48]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FB7185]">
                  {acc.role}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#A1A1AA]">{acc.email}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2.5 w-full"
                onClick={() => handleDemoSignIn(acc.email)}
              >
                Sign in as {acc.role.replace('_', ' ')}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, cities } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityId, setCityId] = useState('chennai');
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
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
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
    await new Promise((r) => setTimeout(r, 450));
    const res = register({ name, email, phone, password, cityId });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/profile');
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-white/10 bg-[#111114] p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-white">Create Your CineBook Account</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Save your favorite cinemas, smart seat preferences, and digital QR passes.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#F87171]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Full Name</label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sundar"
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] pl-10 pr-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] pl-10 pr-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98400 12345"
                  required
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] pl-10 pr-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Preferred City</label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  required
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 pr-9 text-sm text-white focus:border-[#E11D48] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#D4D4D8]">
                Confirm Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                required
                className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#A1A1AA]">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 accent-[#E11D48]"
            />
            <span>
              I accept the{' '}
              <Link to="/info/terms" className="text-white underline">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/info/privacy" className="text-white underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[#A1A1AA]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#E11D48] hover:underline">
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
      <div className="rounded-3xl border border-white/10 bg-[#111114] p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-white">Reset Password</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Enter your CineBook email to receive a simulated password reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-4 text-xs text-[#4ADE80]">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" /> Reset Link Dispatched (Demo)
            </div>
            <p className="mt-1 text-[#D4D4D8]">
              If an account exists for <span className="text-white">{email}</span>, a reset
              instruction has been simulated. Demo accounts continue using{' '}
              <code className="text-white">Password@123</code>.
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
              className="h-11 w-full rounded-xl border border-white/10 bg-[#18181F] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
            <Button type="submit" className="w-full" size="lg">
              Send Reset Link
            </Button>
            <div className="text-center">
              <Link to="/login" className="text-xs text-[#A1A1AA] hover:text-white">
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
