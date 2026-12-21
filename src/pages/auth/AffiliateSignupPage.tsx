import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthShell, authInputClass } from '../../components/auth/AuthShell';
import { AuthRoleSwitch } from '../../components/auth/AuthChoice';
import { SetupFeeCheckout } from '../../components/affiliate/SetupFeeCheckout';
import { Button } from '../../components/ui/Button';
import { US_STATES } from '../../data/mockData';
import { formatCurrency } from '../../utils/format';
import { ApiClientError } from '../../api/client';
import {
  fetchAffiliateSignupOffer,
  submitAffiliateSignup,
  type AffiliateSignupOffer,
  type AffiliateSignupResult,
} from '../../api/affiliateSignup';

const EMPTY = {
  name: '',
  contactName: '',
  email: '',
  phone: '',
  city: '',
  state: 'TX',
  subdomain: '',
  password: '',
  confirmPassword: '',
};

export const AffiliateSignupPage: React.FC = () => {
  const [form, setForm] = useState(EMPTY);
  const [offer, setOffer] = useState<AffiliateSignupOffer | null>(null);
  const [created, setCreated] = useState<AffiliateSignupResult['affiliate'] | null>(null);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAffiliateSignupOffer();
        if (!cancelled) setOffer(res.data);
      } catch {
        if (!cancelled) {
          setOffer({
            setupFee: 1000,
            monthlyFee: 500,
            paypal: { enabled: false, clientId: '', env: 'sandbox', currency: 'USD' },
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setupFee = created?.setupFee ?? offer?.setupFee ?? 1000;
  const monthlyFee = created?.monthlyFee ?? offer?.monthlyFee ?? 500;
  const feesReady = Boolean(offer || created);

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
      const res = await submitAffiliateSignup({
        name: form.name.trim(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        state: form.state,
        subdomain: form.subdomain.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setCreated(res.data.affiliate);
      setPaid(res.data.affiliate.setupFeePaid || res.data.affiliate.setupFee <= 0);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not create the affiliate account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell
      wide
      footer="Admin reviews every new affiliate before the storefront goes live."
      title="Open a storefront under your name."
      description="You set the sell price on assigned treatments. Your commission is the markup over the Becoming base price."
      aside={
        <div className="space-y-4 border-t border-white/10 pt-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-2xl text-[#F5A623] tabular-nums">
                {feesReady ? formatCurrency(setupFee) : '—'}
              </div>
              <div className="mt-1 text-xs text-[#B7B1A8]">Setup and first month</div>
            </div>
            <div>
              <div className="text-2xl text-[#F5A623] tabular-nums">
                {feesReady ? formatCurrency(monthlyFee) : '—'}
              </div>
              <div className="mt-1 text-xs text-[#B7B1A8]">Monthly after that</div>
            </div>
          </div>
        </div>
      }
    >
      {!created ? (
        <div className="space-y-6">
          <AuthRoleSwitch active="affiliate" patientTo="/patient/signup" />
          <div>
            <h2
              className="text-[2.15rem] leading-none text-[var(--text)]"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
            >
              Create an affiliate account
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              {feesReady
                ? `${formatCurrency(setupFee)} covers setup and the first month, then ${formatCurrency(monthlyFee)} monthly.`
                : 'Loading current account fees.'}{' '}
              Already registered?{' '}
              <Link to="/login" className="font-medium text-[#B8741A] hover:underline">
                Sign in
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:hidden">
            <div>
              <div className="text-lg font-semibold tabular-nums">
                {feesReady ? formatCurrency(setupFee) : '—'}
              </div>
              <div className="text-xs text-[var(--muted)]">Setup and first month</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums">
                {feesReady ? formatCurrency(monthlyFee) : '—'}
              </div>
              <div className="text-xs text-[var(--muted)]">Monthly after that</div>
            </div>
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-[var(--text)]">Business</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm text-[var(--muted)]">
                  Business name
                  <input
                    required
                    autoComplete="organization"
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    className={`${authInputClass} mt-1.5`}
                  />
                </label>
                <label className="block text-sm text-[var(--muted)]">
                  Contact name
                  <input
                    required
                    autoComplete="name"
                    value={form.contactName}
                    onChange={(e) => update('contactName', e.target.value)}
                    className={`${authInputClass} mt-1.5`}
                  />
                </label>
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
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-[var(--text)]">Location</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm text-[var(--muted)]">
                  City
                  <input
                    required
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    className={`${authInputClass} mt-1.5`}
                  />
                </label>
                <label className="block text-sm text-[var(--muted)]">
                  State
                  <select
                    value={form.state}
                    onChange={(e) => update('state', e.target.value)}
                    className={`${authInputClass} mt-1.5`}
                  >
                    {US_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </fieldset>

            <label className="block text-sm text-[var(--muted)]">
              Store address
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_rgba(245,166,35,0.18)]">
                <input
                  value={form.subdomain}
                  onChange={(e) => update('subdomain', e.target.value.toLowerCase())}
                  placeholder="yourbrand"
                  className="h-12 min-w-0 flex-1 bg-transparent px-3.5 text-sm text-[var(--text)] outline-none"
                />
                <span className="flex items-center border-l border-[var(--border)] bg-[var(--elevated)] px-3 text-xs text-[var(--muted)]">
                  .becoming.health
                </span>
              </div>
              <span className="mt-1.5 block text-xs text-[var(--muted)]">
                Optional. Used after admin approval.
              </span>
            </label>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-[var(--text)]">Password</legend>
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
              <p className="text-xs text-[var(--muted)]">Use at least 8 characters.</p>
            </fieldset>

            <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full">
              Create account
            </Button>
          </form>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-6 w-6 text-[var(--status-success)]" />
            <div>
              <h2
                className="text-[2.15rem] leading-none"
                style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
              >
                Account created
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                {paid
                  ? `${created.name} is under review. You can sign in after admin approval.`
                  : `${created.name} is created. Pay the setup fee to finish account creation.`}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Setup and first month</span>
              <span className="font-medium tabular-nums">{formatCurrency(setupFee)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Monthly after that</span>
              <span className="font-medium tabular-nums">{formatCurrency(monthlyFee)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[var(--muted)]">Store address</span>
              <span className="font-medium">{created.subdomain}.becoming.health</span>
            </div>
          </div>

          {setupFee > 0 && !paid && (
            <SetupFeeCheckout setupFee={setupFee} onPaid={() => setPaid(true)} />
          )}

          {paid ? (
            <>
              <p className="text-sm text-[var(--status-success)]">
                Setup fee paid. Your account is under review.
              </p>
              <p className="text-sm text-[var(--muted)]">
                You can sign in after admin approval.
              </p>
              <Link to="/login" className="block text-center text-sm font-medium text-[#B8741A] hover:underline">
                Back to sign in
              </Link>
            </>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              The portal and storefront stay closed until the setup fee is paid.
            </p>
          )}
        </div>
      )}
    </AuthShell>
  );
};
