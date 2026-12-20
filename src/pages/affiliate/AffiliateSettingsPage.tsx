import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { Partner } from '../../types';
import { US_STATES } from '../../data/mockData';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { Select } from '../../components/ui/Select';
import { Toggle } from '../../components/ui/Toggle';
import { Tabs } from '../../components/ui/Tabs';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { ApiClientError } from '../../api/client';
import { changePasswordRequest } from '../../api/auth';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../utils/format';
import { SetupFeeCheckout } from '../../components/affiliate/SetupFeeCheckout';
import {
  getPatientStorefrontUrl,
  getStorefrontProductionHost,
} from '../../utils/storefrontUrl';

type TabId = 'profile' | 'payout' | 'storefront' | 'notifications' | 'security';

export const AffiliateSettingsPage: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [tab, setTab] = useState<TabId>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [profile, setProfile] = useState({
    contactName: '',
    phone: '',
    city: '',
    state: '',
  });
  const [payout, setPayout] = useState({
    legalName: '',
    billingEmail: '',
    payoutMethod: 'paypal' as 'ach' | 'paypal' | 'wire' | 'check',
    payoutEmail: '',
    bankName: '',
    accountLast4: '',
  });
  const [store, setStore] = useState({
    brandName: '',
    tagline: '',
    logoUrl: '',
    primaryColor: '#0B0B10',
    accentColor: '#F5A623',
    supportEmail: '',
    customDomain: '',
    isPublished: false,
  });
  const [notifs, setNotifs] = useState({
    orderEmail: true,
    payoutEmail: true,
    weeklyDigest: false,
  });
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [fees, setFees] = useState({ setupFee: 1000, monthlyFee: 500 });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [res, feeRes] = await Promise.all([
          affiliatePortalApi.fetchMyAffiliate(),
          affiliatePortalApi.fetchAffiliateFees().catch(() => null),
        ]);
        if (cancelled) return;
        const a = res.data;
        setPartner(a);
        if (feeRes?.data) setFees(feeRes.data);
        setProfile({
          contactName: a.contactName || '',
          phone: a.phone || '',
          city: a.city || '',
          state: a.state || '',
        });
        setPayout({
          legalName: a.account?.legalName || a.name || '',
          billingEmail: a.account?.billingEmail || a.email || '',
          payoutMethod: (a.account?.payoutMethod as typeof payout.payoutMethod) || 'paypal',
          payoutEmail: a.account?.payoutEmail || a.email || '',
          bankName: a.account?.bankName || '',
          accountLast4: a.account?.accountLast4 || '',
        });
        setStore({
          brandName: a.storefront?.brandName || a.name || '',
          tagline: a.storefront?.tagline || '',
          logoUrl: a.storefront?.logoUrl || '',
          primaryColor: a.storefront?.primaryColor || '#0B0B10',
          accentColor: a.storefront?.accentColor || '#F5A623',
          supportEmail: a.storefront?.supportEmail || a.email || '',
          customDomain: a.storefront?.customDomain || '',
          isPublished: Boolean(a.storefront?.isPublished),
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load settings');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await affiliatePortalApi.updateMySettings({
        contactName: profile.contactName.trim(),
        phone: profile.phone.trim() || null,
        city: profile.city.trim() || null,
        state: profile.state || null,
      });
      setPartner(res.data);
      addToast({ title: 'Profile saved', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not save profile',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const savePayout = async () => {
    setSaving(true);
    try {
      const res = await affiliatePortalApi.updateMySettings({
        legalName: payout.legalName.trim(),
        billingEmail: payout.billingEmail.trim() || null,
        payoutMethod: payout.payoutMethod,
        payoutEmail: payout.payoutEmail.trim() || null,
        bankName: payout.bankName.trim() || null,
        accountLast4: payout.accountLast4.trim() || null,
      });
      setPartner(res.data);
      addToast({ title: 'Payout settings saved', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not save payout',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const saveStorefront = async () => {
    if (!store.brandName.trim()) {
      addToast({ title: 'Brand name required', variant: 'warning' });
      return;
    }
    setSaving(true);
    try {
      const res = await affiliatePortalApi.updateMyStorefront({
        brandName: store.brandName.trim(),
        tagline: store.tagline.trim() || null,
        logoUrl: store.logoUrl.trim() || null,
        primaryColor: store.primaryColor,
        accentColor: store.accentColor,
        supportEmail: store.supportEmail.trim() || null,
        customDomain: store.customDomain.trim() || null,
        isPublished: store.isPublished,
      });
      setPartner(res.data);
      addToast({ title: 'Storefront saved', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not save storefront',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current) {
      addToast({ title: 'Current password required', variant: 'error' });
      return;
    }
    if (passwordForm.next.length < 8 || passwordForm.next !== passwordForm.confirm) {
      addToast({
        title: 'Password validation failed',
        description: 'New password must be 8+ characters and match confirmation.',
        variant: 'error',
      });
      return;
    }
    setPasswordSaving(true);
    try {
      await changePasswordRequest({
        currentPassword: passwordForm.current,
        newPassword: passwordForm.next,
        confirmPassword: passwordForm.confirm,
      });
      setPasswordForm({ current: '', next: '', confirm: '' });
      addToast({
        title: 'Password changed',
        description: 'Use the new password the next time you sign in.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not change password',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !partner) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load settings</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  const subdomain = partner.storefront?.subdomain || partner.code.toLowerCase();

  return (
    <PageTransition className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Account, payouts, and storefront branding for {partner.name}.
          </p>
        </div>
        <Badge variant={partner.status === 'Active' ? 'success' : 'warning'}>{partner.status}</Badge>
      </div>

      <Tabs
        tabs={[
          { id: 'profile', label: 'Profile' },
          { id: 'payout', label: 'Payouts' },
          { id: 'storefront', label: 'Storefront' },
          { id: 'notifications', label: 'Notifications' },
          { id: 'security', label: 'Security' },
        ]}
        activeTab={tab}
        onChange={(id) => setTab(id as TabId)}
        variant="segmented"
      />

      {tab === 'profile' && partner.setupFeePaid === false && (
        <Card className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Setup fee unpaid</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Finish account creation by paying {formatCurrency(partner.setupFeeAmount || fees.setupFee)}.
              Admin still reviews the account before the storefront goes live.
            </p>
          </div>
          <SetupFeeCheckout
            setupFee={partner.setupFeeAmount || fees.setupFee}
            onPaid={() => {
              setPartner((current) => (current ? { ...current, setupFeePaid: true } : current));
              addToast({
                title: 'Setup fee paid',
                description: 'Admin will review the account next.',
                variant: 'success',
              });
            }}
          />
        </Card>
      )}

      {tab === 'profile' && (
        <Card className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Login email">
              <Input value={currentUser?.email || partner.email} disabled />
            </Field>
            <Field label="Affiliate code">
              <Input value={partner.code} disabled />
            </Field>
            <Field label="Account creation / first month">
              <Input value={formatCurrency(fees.setupFee)} disabled />
            </Field>
            <Field label="Monthly fee after first month">
              <Input value={formatCurrency(fees.monthlyFee)} disabled />
            </Field>
            <Field label="Contact name">
              <Input
                value={profile.contactName}
                onChange={(e) => setProfile((p) => ({ ...p, contactName: e.target.value }))}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </Field>
            <Field label="City">
              <Input
                value={profile.city}
                onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
              />
            </Field>
            <Field label="State">
              <Select
                value={profile.state}
                onChange={(e) => setProfile((p) => ({ ...p, state: e.target.value }))}
                options={US_STATES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))}
              />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" loading={saving} onClick={saveProfile}>
              Save profile
            </Button>
          </div>
        </Card>
      )}

      {tab === 'payout' && (
        <Card className="space-y-4">
          <p className="text-sm text-[var(--muted)]">
            Commission payouts are processed by Becoming. Keep banking details current.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Legal name">
              <Input
                value={payout.legalName}
                onChange={(e) => setPayout((p) => ({ ...p, legalName: e.target.value }))}
              />
            </Field>
            <Field label="Billing email">
              <Input
                type="email"
                value={payout.billingEmail}
                onChange={(e) => setPayout((p) => ({ ...p, billingEmail: e.target.value }))}
              />
            </Field>
            <Field label="Payout method">
              <Select
                value={payout.payoutMethod}
                onChange={(e) =>
                  setPayout((p) => ({
                    ...p,
                    payoutMethod: e.target.value as typeof payout.payoutMethod,
                  }))
                }
                options={[
                  { value: 'paypal', label: 'PayPal' },
                  { value: 'ach', label: 'ACH' },
                  { value: 'wire', label: 'Wire' },
                  { value: 'check', label: 'Check' },
                ]}
              />
            </Field>
            <Field label="Payout email">
              <Input
                type="email"
                value={payout.payoutEmail}
                onChange={(e) => setPayout((p) => ({ ...p, payoutEmail: e.target.value }))}
              />
            </Field>
            <Field label="Bank name">
              <Input
                value={payout.bankName}
                onChange={(e) => setPayout((p) => ({ ...p, bankName: e.target.value }))}
              />
            </Field>
            <Field label="Account last 4">
              <Input
                value={payout.accountLast4}
                maxLength={4}
                onChange={(e) => setPayout((p) => ({ ...p, accountLast4: e.target.value }))}
              />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" loading={saving} onClick={savePayout}>
              Save payout settings
            </Button>
          </div>
        </Card>
      )}

      {tab === 'storefront' && (
        <div className="grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3 space-y-4">
            <Field label="Brand name">
              <Input
                value={store.brandName}
                onChange={(e) => setStore((s) => ({ ...s, brandName: e.target.value }))}
              />
            </Field>
            <Field label="Tagline">
              <Input
                value={store.tagline}
                onChange={(e) => setStore((s) => ({ ...s, tagline: e.target.value }))}
              />
            </Field>
            <Field label="Logo URL">
              <Input
                value={store.logoUrl}
                onChange={(e) => setStore((s) => ({ ...s, logoUrl: e.target.value }))}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Primary">
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={store.primaryColor}
                    onChange={(e) => setStore((s) => ({ ...s, primaryColor: e.target.value }))}
                    className="h-10 w-12 rounded-lg border border-[var(--border)]"
                  />
                  <Input
                    value={store.primaryColor}
                    onChange={(e) => setStore((s) => ({ ...s, primaryColor: e.target.value }))}
                  />
                </div>
              </Field>
              <Field label="Accent">
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={store.accentColor}
                    onChange={(e) => setStore((s) => ({ ...s, accentColor: e.target.value }))}
                    className="h-10 w-12 rounded-lg border border-[var(--border)]"
                  />
                  <Input
                    value={store.accentColor}
                    onChange={(e) => setStore((s) => ({ ...s, accentColor: e.target.value }))}
                  />
                </div>
              </Field>
            </div>
            <Field label="Support email">
              <Input
                type="email"
                value={store.supportEmail}
                onChange={(e) => setStore((s) => ({ ...s, supportEmail: e.target.value }))}
              />
            </Field>
            <Field
              label="Custom domain"
              hint={`Patients open this shop on its own website. Default: ${getStorefrontProductionHost(subdomain)}`}
            >
              <Input
                value={store.customDomain}
                onChange={(e) => setStore((s) => ({ ...s, customDomain: e.target.value }))}
                placeholder="shop.yourbrand.com"
              />
            </Field>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3">
              <div>
                <div className="text-sm font-medium">Publish storefront</div>
                <div className="text-xs text-[var(--muted)]">
                  The shop can go live after the setup fee is paid and admin approval.
                </div>
              </div>
              <Toggle
                checked={store.isPublished}
                disabled={partner.status !== 'Active' || partner.setupFeePaid === false}
                onChange={(v) => setStore((s) => ({ ...s, isPublished: v }))}
              />
            </div>
            <div className="flex justify-end">
              <Button variant="primary" loading={saving} onClick={saveStorefront}>
                Save storefront
              </Button>
            </div>
          </Card>
          <Card className="lg:col-span-2 space-y-3">
            <h2 className="text-sm font-medium text-[var(--muted)]">Preview</h2>
            <div
              className="rounded-2xl p-5 min-h-[200px]"
              style={{
                background: `linear-gradient(145deg, ${store.primaryColor} 0%, color-mix(in srgb, ${store.primaryColor} 70%, #1a1a1a) 100%)`,
              }}
            >
              <div className="flex items-center gap-3">
                {store.logoUrl ? (
                  <img src={store.logoUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
                ) : (
                  <div
                    className="h-10 w-10 rounded-lg flex items-center justify-center text-sm font-semibold"
                    style={{ background: store.accentColor, color: '#111' }}
                  >
                    {(store.brandName || 'B').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="text-white min-w-0">
                  <div className="font-semibold truncate">{store.brandName || 'Brand'}</div>
                  <div className="text-xs text-white/65 truncate">
                    {store.tagline || 'Tagline'}
                  </div>
                </div>
              </div>
              <div className="mt-4 text-xs text-white/55 font-mono truncate">
                {getStorefrontProductionHost(subdomain, store.customDomain)}
              </div>
            </div>
            {partner.status === 'Active' && partner.setupFeePaid !== false ? (
              <a
                href={getPatientStorefrontUrl(subdomain, store.customDomain, !store.isPublished)}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-[#F5A623] hover:underline"
              >
                Open live shop ↗
              </a>
            ) : (
              <p className="text-xs text-[var(--muted)]">
                The storefront opens after the setup fee is paid and admin approval.
              </p>
            )}
            <Link to="/affiliate/storefront" className="block text-xs font-medium text-[#F5A623] hover:underline">
              Full storefront editor ↗
            </Link>
            <Link to="/affiliate/products" className="block text-xs font-medium text-[#F5A623] hover:underline">
              Edit product prices ↗
            </Link>
          </Card>
        </div>
      )}

      {tab === 'security' && (
        <Card>
          <h2 className="text-lg font-semibold">Change password</h2>
          <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
            Update the password for {currentUser?.email || partner.email}.
          </p>
          <form onSubmit={savePassword} className="space-y-4 max-w-md">
            <Field label="Current password">
              <Input
                type="password"
                autoComplete="current-password"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
              />
            </Field>
            <Field label="New password" hint="At least 8 characters">
              <Input
                type="password"
                autoComplete="new-password"
                value={passwordForm.next}
                onChange={(e) => setPasswordForm((p) => ({ ...p, next: e.target.value }))}
              />
            </Field>
            <Field label="Confirm new password">
              <Input
                type="password"
                autoComplete="new-password"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm((p) => ({ ...p, confirm: e.target.value }))}
              />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={passwordSaving}>
                Update password
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card className="space-y-4">
          <p className="text-sm text-[var(--muted)]">
            Preference toggles are saved locally for now; email delivery wires with order sync.
          </p>
          {[
            {
              key: 'orderEmail' as const,
              title: 'Order updates',
              desc: 'Email when referred orders change status',
            },
            {
              key: 'payoutEmail' as const,
              title: 'Payout notices',
              desc: 'Email when commissions are paid',
            },
            {
              key: 'weeklyDigest' as const,
              title: 'Weekly digest',
              desc: 'Summary of revenue and top products',
            },
          ].map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] px-4 py-3"
            >
              <div>
                <div className="text-sm font-medium">{row.title}</div>
                <div className="text-xs text-[var(--muted)]">{row.desc}</div>
              </div>
              <Toggle
                checked={notifs[row.key]}
                onChange={(v) => setNotifs((n) => ({ ...n, [row.key]: v }))}
              />
            </div>
          ))}
          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={() =>
                addToast({
                  title: 'Notification prefs saved',
                  description: 'Applied for this browser session.',
                  variant: 'success',
                })
              }
            >
              Save preferences
            </Button>
          </div>
        </Card>
      )}
    </PageTransition>
  );
};
