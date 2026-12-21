import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AuthShell, authInputClass } from '../../components/auth/AuthShell';
import { AuthChoice } from '../../components/auth/AuthChoice';
import { Button } from '../../components/ui/Button';
import { useAppStore } from '../../store/useAppStore';
import { DEMO_USERS } from '../../data/mockData';
import type { RoleId } from '../../types';
import {
  handoffPatientToStorefront,
  isStorefrontCheckoutReturn,
  readReturnParam,
} from '../../utils/patientReturn';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { returnUrl } = readReturnParam(location.search);
  const login = useAppStore((s) => s.login);
  const loginAsRole = useAppStore((s) => s.loginAsRole);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, password, remember);
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        const portal = useAppStore.getState().currentUser?.portal;
        if (portal === 'patient' && isStorefrontCheckoutReturn(returnUrl) && handoffPatientToStorefront(returnUrl)) {
          return;
        }
        navigate(
          portal === 'affiliate' ? '/affiliate' : portal === 'patient' ? '/patient' : '/dashboard',
          { replace: true }
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRole = (role: RoleId) => {
    loginAsRole(role);
    navigate('/dashboard', { replace: true });
  };

  return (
    <AuthShell
      title="Welcome back."
      description="Sign in to your patient account, affiliate storefront, or Becoming admin portal."
      footer="Patients, affiliates, and admin use this same sign-in."
      aside={
        <ul className="space-y-3 pt-2 text-sm text-[#D8D2C8]">
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Patients buy treatments and follow every order.
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Affiliates set the sell price and keep the markup.
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Admin reviews partners and the catalog.
          </li>
        </ul>
      }
    >
      <div className="space-y-7">
        <div>
          <h2
            className="text-[2.15rem] leading-none text-[var(--text)]"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
          >
            Sign in
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Use the email on your Becoming account.{' '}
            <Link to={`/signup${location.search}`} className="font-medium text-[#B8741A] hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#D64545]/30 bg-[#D64545]/10 px-4 py-3 text-sm text-[#D64545]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className={authInputClass}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="text-sm font-medium text-[var(--text)]">
                Password
              </label>
              <Link to="/forgot-password" className="text-sm font-medium text-[#B8741A] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={`${authInputClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[var(--muted)]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            Remember this device for 30 days
          </label>

          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            Sign in
          </Button>
        </form>

        <AuthChoice patientTo={`/patient/signup${location.search}`} />

        <details className="rounded-2xl border border-[var(--border)] bg-[var(--elevated)]/60 px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-[var(--muted)]">
            Demo roles
          </summary>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
            These use mock data. Use the form above for live accounts.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_USERS.map((u) => (
              <button
                key={u.role}
                type="button"
                onClick={() => handleQuickRole(u.role)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-left"
              >
                <div className="text-xs font-semibold text-[var(--text)]">{u.roleLabel}</div>
                <div className="mt-0.5 truncate text-[11px] text-[var(--muted)]">{u.name}</div>
              </button>
            ))}
          </div>
        </details>
      </div>
    </AuthShell>
  );
};
