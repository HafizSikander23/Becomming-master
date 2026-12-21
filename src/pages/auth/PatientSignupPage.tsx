import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AuthShell, authInputClass } from '../../components/auth/AuthShell';
import { AuthRoleSwitch } from '../../components/auth/AuthChoice';
import { Button } from '../../components/ui/Button';
import { ApiClientError } from '../../api/client';
import {
  fetchPatientSignupContext,
  submitPatientSignup,
  type PatientSignupContext,
} from '../../api/patientSignup';
import { meRequest, mapApiRole } from '../../api/auth';
import { useAppStore } from '../../store/useAppStore';
import {
  handoffPatientToStorefront,
  isStorefrontCheckoutReturn,
  readReturnParam,
} from '../../utils/patientReturn';

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

export const PatientSignupPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const hydrateSession = useAppStore((s) => s.hydrateSession);
  const { store, host, returnUrl } = readReturnParam(location.search);

  const [form, setForm] = useState(EMPTY);
  const [context, setContext] = useState<PatientSignupContext | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchPatientSignupContext({ store, host });
        if (!cancelled) setContext(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Could not load signup details.');
          setContext({
            source: store || host ? 'storefront' : 'landing',
            store: store || null,
            brandName: 'Becoming',
            affiliateId: null,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [store, host]);

  const fromStorefront = context?.source === 'storefront';

  const update = (key: keyof typeof EMPTY, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await submitPatientSignup({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        store: store || undefined,
        host: host || undefined,
      });
      await hydrateSession();
      const me = await meRequest();
      if (mapApiRole(me.user.roleCode) !== 'patient') {
        throw new Error('This signup created a non-patient account.');
      }
      if (isStorefrontCheckoutReturn(returnUrl) && handoffPatientToStorefront(returnUrl)) return;
      navigate('/patient', { replace: true });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not create the patient account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell
      title={fromStorefront ? `Create an account for ${context?.brandName || 'this store'}.` : 'Create your Becoming account.'}
      description={
        fromStorefront
          ? 'You came from a partner storefront. After you sign up you can buy products, and that partner keeps the commission on the sale.'
          : 'Create an account on the main site, then shop treatments at Becoming prices.'
      }
      footer="A patient account is required before checkout."
      aside={
        <ul className="space-y-3 pt-2 text-sm text-[#D8D2C8]">
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Direct signup is saved as a main-site account.
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Storefront signup keeps the partner and store that referred you.
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Checkout stays closed until the account exists.
          </li>
        </ul>
      }
    >
      <div className="space-y-6">
        <AuthRoleSwitch active="patient" patientTo={`/patient/signup${location.search}`} />
        <div>
          <h2
            className="text-[2.15rem] leading-none text-[var(--text)]"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
          >
            Create a patient account
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            {fromStorefront
              ? `Signing up from ${context?.brandName || 'a partner storefront'}.`
              : 'You need this account before you can buy treatments.'}{' '}
            Already registered?{' '}
            <Link
              to={`/login${location.search}`}
              className="font-medium text-[#B8741A] hover:underline"
            >
              Sign in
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
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-[var(--muted)]">
              First name
              <input
                required
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) => update('firstName', e.target.value)}
                className={`${authInputClass} mt-1.5`}
              />
            </label>
            <label className="block text-sm text-[var(--muted)]">
              Last name
              <input
                required
                autoComplete="family-name"
                value={form.lastName}
                onChange={(e) => update('lastName', e.target.value)}
                className={`${authInputClass} mt-1.5`}
              />
            </label>
          </div>

          <label className="block text-sm text-[var(--muted)]">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className={`${authInputClass} mt-1.5`}
            />
          </label>

          <label className="block text-sm text-[var(--muted)]">
            Phone
            <input
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              className={`${authInputClass} mt-1.5`}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-[var(--muted)]">
              Password
              <div className="relative mt-1.5">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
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
            </label>
            <label className="block text-sm text-[var(--muted)]">
              Confirm password
              <input
                required
                type={showPassword ? 'text' : 'password'}
                minLength={8}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
                className={`${authInputClass} mt-1.5`}
              />
            </label>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full">
            Create account
          </Button>
        </form>
      </div>
    </AuthShell>
  );
};
