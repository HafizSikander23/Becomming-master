import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe2,
  Package,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { US_STATES } from '../data/mockData';
import type { PartnerStatus, PartnerTier } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Stepper } from '../components/ui/Stepper';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Field, Input, Textarea } from '../components/ui/Field';
import { Select } from '../components/ui/Select';
import { SearchInput } from '../components/ui/SearchInput';
import { Toggle } from '../components/ui/Toggle';
import { formatCurrency } from '../utils/format';
import { getStorefrontRootDomain } from '../utils/storefrontUrl';
import { fetchAffiliateFees } from '../api/settings';

const STEPS = ['Organization', 'Storefront', 'Catalog', 'Payout & review'] as const;

interface ProductAssignRow {
  productId: string;
  enabled: boolean;
  customPrice: string;
}

interface FormState {
  name: string;
  code: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: PartnerStatus;
  tier: PartnerTier;
  contractStart: string;
  notes: string;
  brandName: string;
  subdomain: string;
  customDomain: string;
  logoUrl: string;
  accentColor: string;
  primaryColor: string;
  tagline: string;
  commissionRate: number;
  payoutMethod: 'ach' | 'paypal' | 'wire' | 'check';
  payoutEmail: string;
  productAssignments: ProductAssignRow[];
}

const EMPTY: FormState = {
  name: '',
  code: '',
  contactName: '',
  email: '',
  phone: '',
  city: '',
  state: 'NY',
  status: 'Pending',
  tier: 'Emerging',
  contractStart: new Date().toISOString().slice(0, 10),
  notes: '',
  brandName: '',
  subdomain: '',
  customDomain: '',
  logoUrl: '',
  accentColor: '#F5A623',
  primaryColor: '#0B0B10',
  tagline: '',
  commissionRate: 10,
  payoutMethod: 'ach',
  payoutEmail: '',
  productAssignments: [],
};

export const PartnerCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const addPartner = useAppStore((s) => s.addPartner);
  const treatments = useAppStore((s) => s.treatments);
  const fetchTreatments = useAppStore((s) => s.fetchTreatments);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showAssignedOnly, setShowAssignedOnly] = useState(false);
  const [fees, setFees] = useState({ setupFee: 1000, monthlyFee: 500 });

  useEffect(() => {
    void fetchTreatments();
  }, [fetchTreatments, authMode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAffiliateFees();
        if (!cancelled) setFees(res.data);
      } catch {
        /* keep defaults if settings API is unavailable */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!can('partners', 'create')) navigate('/partners', { replace: true });
  }, [can, navigate]);

  const assignmentMap = useMemo(() => {
    const map = new Map<string, ProductAssignRow>();
    form.productAssignments.forEach((row) => map.set(row.productId, row));
    return map;
  }, [form.productAssignments]);

  const enabledProducts = form.productAssignments.filter((p) => p.enabled);
  const customPricedCount = enabledProducts.filter((p) => p.customPrice.trim() !== '').length;

  const catalogProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return treatments
      .filter((t) => t.active)
      .filter((t) => {
        const assigned = assignmentMap.get(t.id);
        if (showAssignedOnly && !assigned?.enabled) return false;
        if (!q) return true;
        return (
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.heroshipPharmacyName || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 100);
  }, [treatments, productSearch, showAssignedOnly, assignmentMap]);

  const storePreviewHost = useMemo(() => {
    const sub =
      form.subdomain.trim() || form.code.toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'partner';
    return form.customDomain.trim() || `${sub}.${getStorefrontRootDomain()}`;
  }, [form.subdomain, form.code, form.customDomain]);

  const setProductEnabled = (productId: string, enabled: boolean) => {
    setForm((f) => {
      const existing = f.productAssignments.find((p) => p.productId === productId);
      if (existing) {
        return {
          ...f,
          productAssignments: f.productAssignments.map((p) =>
            p.productId === productId ? { ...p, enabled } : p
          ),
        };
      }
      if (!enabled) return f;
      return {
        ...f,
        productAssignments: [...f.productAssignments, { productId, enabled: true, customPrice: '' }],
      };
    });
  };

  const setProductCustomPrice = (productId: string, customPrice: string) => {
    setForm((f) => {
      const existing = f.productAssignments.find((p) => p.productId === productId);
      if (existing) {
        return {
          ...f,
          productAssignments: f.productAssignments.map((p) =>
            p.productId === productId ? { ...p, customPrice, enabled: true } : p
          ),
        };
      }
      return {
        ...f,
        productAssignments: [...f.productAssignments, { productId, enabled: true, customPrice }],
      };
    });
  };

  const validateStep = (idx: number): boolean => {
    setError('');
    if (idx === 0) {
      if (!form.name.trim()) {
        setError('Affiliate name is required.');
        return false;
      }
      if (!form.code.trim()) {
        setError('Affiliate code is required.');
        return false;
      }
      if (!form.email.trim() || !form.email.includes('@')) {
        setError('A valid email is required.');
        return false;
      }
      if (!form.contactName.trim()) {
        setError('Contact name is required.');
        return false;
      }
      if (!form.city.trim()) {
        setError('City is required.');
        return false;
      }
    }
    if (idx === 1) {
      const sub =
        form.subdomain.trim() || form.code.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      if (!sub || sub.length < 2) {
        setError('Subdomain must be at least 2 characters.');
        return false;
      }
      if (!/^[a-z0-9-]+$/.test(sub)) {
        setError('Subdomain can only use lowercase letters, numbers, and hyphens.');
        return false;
      }
    }
    if (idx === 2 && enabledProducts.length === 0) {
      setError('Assign at least one product this affiliate can sell.');
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const goBack = () => {
    setError('');
    setStep((s) => Math.max(0, s - 1));
  };

  const submit = async () => {
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) {
      setStep(0);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const subdomain =
        form.subdomain.trim() || form.code.toLowerCase().replace(/[^a-z0-9-]/g, '-');
      const products = enabledProducts.map((p) => ({
        productId: p.productId,
        enabled: true,
        customPrice: p.customPrice.trim() === '' ? null : Number(p.customPrice),
      }));

      await addPartner({
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        contactName: form.contactName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        state: form.state,
        status: form.status,
        tier: form.tier,
        contractStart: form.contractStart,
        notes: form.notes.trim() || undefined,
        storefront: {
          brandName: form.brandName.trim() || form.name.trim(),
          tagline: form.tagline.trim() || null,
          subdomain,
          customDomain: form.customDomain.trim() || undefined,
          logoUrl: form.logoUrl.trim() || undefined,
          primaryColor: form.primaryColor,
          accentColor: form.accentColor,
          supportEmail: form.email.trim(),
          isPublished: form.status === 'Active',
        },
        account: {
          legalName: form.name.trim(),
          billingEmail: form.email.trim(),
          payoutMethod: form.payoutMethod,
          payoutEmail: form.payoutEmail.trim() || form.email.trim(),
        },
        commission: {
          defaultType: 'percentage',
          defaultRate: form.commissionRate,
          rules: [],
        },
        domains: form.customDomain.trim()
          ? [{ host: form.customDomain.trim().toLowerCase(), type: 'custom' as const }]
          : undefined,
        products,
        productIds: products.map((p) => p.productId),
      });
      navigate('/partners');
    } catch {
      setError('Could not create affiliate. Check the form and try again.');
    } finally {
      setSaving(false);
    }
  };

  const stepIcon = [Building2, Globe2, Package, Wallet][step];
  const StepIcon = stepIcon;

  return (
    <PageTransition className="space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate('/partners')}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Partners
          </button>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Add affiliate
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)] max-w-xl">
            Approve a partner, launch their storefront, assign catalog, then set payout — one
            guided flow.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="gold">{STEPS[step]}</Badge>
          <span className="text-xs text-[var(--muted)] tabular-nums">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-[var(--border)] bg-[var(--elevated)]/40 px-5 py-4 sm:px-6">
          <Stepper
            steps={[...STEPS]}
            currentStep={step}
            onStepClick={(idx) => {
              if (idx < step) {
                setError('');
                setStep(idx);
                return;
              }
              for (let i = step; i < idx; i += 1) {
                if (!validateStep(i)) {
                  setStep(i);
                  return;
                }
              }
              setStep(idx);
            }}
          />
        </div>

        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5A623]/12 text-[#F5A623]">
                <StepIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[var(--text)]">{STEPS[step]}</h2>
                <p className="text-sm text-[var(--muted)]">
                  {step === 0 && 'Legal / business identity for this partner.'}
                  {step === 1 && 'Branded landing experience on your domain.'}
                  {step === 2 && 'You control which products they can activate and sell.'}
                  {step === 3 && 'Commission, payout, and a final check before go-live.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-[#FF5C6C]/30 bg-[#FF5C6C]/10 px-3 py-2.5 text-sm text-[#FF5C6C]">
                {error}
              </div>
            )}

            {step === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Affiliate name *">
                  <Input
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        name: e.target.value,
                        brandName: f.brandName || e.target.value,
                      }))
                    }
                    placeholder="Equinox Longevity"
                  />
                </Field>
                <Field label="Code *" hint="Short unique code">
                  <Input
                    value={form.code}
                    onChange={(e) => {
                      const code = e.target.value.toUpperCase();
                      setForm((f) => ({
                        ...f,
                        code,
                        subdomain:
                          f.subdomain || code.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                      }));
                    }}
                    placeholder="EQX"
                  />
                </Field>
                <Field label="Contact name *">
                  <Input
                    value={form.contactName}
                    onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                    placeholder="Jordan Lee"
                  />
                </Field>
                <Field label="Email *">
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        email: e.target.value,
                        payoutEmail: f.payoutEmail || e.target.value,
                      }))
                    }
                    placeholder="partner@example.com"
                  />
                </Field>
                <Field label="Phone">
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </Field>
                <Field label="City *">
                  <Input
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </Field>
                <Field label="State">
                  <Select
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  >
                    {US_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Contract start">
                  <Input
                    type="date"
                    value={form.contractStart}
                    onChange={(e) => setForm((f) => ({ ...f, contractStart: e.target.value }))}
                  />
                </Field>
                <Field label="Status">
                  <Select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as PartnerStatus }))
                    }
                  >
                    {['Pending', 'Active', 'Paused', 'Churned'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Tier">
                  <Select
                    value={form.tier}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, tier: e.target.value as PartnerTier }))
                    }
                  >
                    {['Emerging', 'Growth', 'Strategic'].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Brand name">
                    <Input
                      value={form.brandName}
                      onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))}
                      placeholder={form.name || 'Brand on storefront'}
                    />
                  </Field>
                  <Field label="Tagline">
                    <Input
                      value={form.tagline}
                      onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
                      placeholder="Care that meets you where you are"
                    />
                  </Field>
                  <Field label="Subdomain *" hint={`partner.${getStorefrontRootDomain()}`}>
                    <Input
                      value={form.subdomain}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                        }))
                      }
                      placeholder="equinox"
                    />
                  </Field>
                  <Field label="Custom domain">
                    <Input
                      value={form.customDomain}
                      onChange={(e) => setForm((f) => ({ ...f, customDomain: e.target.value }))}
                      placeholder="shop.equinox.com"
                    />
                  </Field>
                  <Field label="Logo URL" className="sm:col-span-2">
                    <Input
                      value={form.logoUrl}
                      onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </Field>
                  <Field label="Primary color">
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={form.primaryColor}
                        onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                        className="h-11 w-12 rounded-lg border border-[var(--border)] bg-[var(--elevated)] cursor-pointer"
                      />
                      <Input
                        value={form.primaryColor}
                        onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                      />
                    </div>
                  </Field>
                  <Field label="Accent color">
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={form.accentColor}
                        onChange={(e) => setForm((f) => ({ ...f, accentColor: e.target.value }))}
                        className="h-11 w-12 rounded-lg border border-[var(--border)] bg-[var(--elevated)] cursor-pointer"
                      />
                      <Input
                        value={form.accentColor}
                        onChange={(e) => setForm((f) => ({ ...f, accentColor: e.target.value }))}
                      />
                    </div>
                  </Field>
                </div>

                <div
                  className="rounded-2xl border border-[var(--border)] p-5 overflow-hidden"
                  style={{
                    background: `linear-gradient(145deg, ${form.primaryColor} 0%, color-mix(in srgb, ${form.primaryColor} 70%, #1a1a1a) 100%)`,
                  }}
                >
                  <div className="flex items-center gap-3">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt=""
                        className="h-10 w-10 rounded-lg object-cover bg-white/10"
                      />
                    ) : (
                      <div
                        className="h-10 w-10 rounded-lg flex items-center justify-center text-sm font-semibold"
                        style={{ background: form.accentColor, color: '#111' }}
                      >
                        {(form.brandName || form.name || 'B').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 text-white">
                      <div className="font-semibold truncate">
                        {form.brandName || form.name || 'Partner brand'}
                      </div>
                      <div className="text-xs text-white/65 truncate">
                        {form.tagline || 'Storefront preview'}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-xs text-white/55 font-mono truncate">{storePreviewHost}</div>
                  <button
                    type="button"
                    className="mt-4 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
                    style={{ background: form.accentColor, color: '#111' }}
                  >
                    Get started
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted)]">
                    Your master catalog stays full. Only toggled products appear for this
                    affiliate. Sell price is optional markup on your base.
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAssignedOnly}
                      onChange={(e) => setShowAssignedOnly(e.target.checked)}
                      className="rounded border-[var(--border)]"
                    />
                    Assigned only
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant="neutral">{enabledProducts.length} assigned</Badge>
                  <Badge variant="gold">{customPricedCount} custom prices</Badge>
                </div>

                <SearchInput
                  value={productSearch}
                  onChange={setProductSearch}
                  placeholder="Search products, category, pharmacy..."
                  className="w-full"
                />

                <div className="max-h-[420px] overflow-y-auto rounded-xl border border-[var(--border)] divide-y divide-[var(--border)]">
                  {catalogProducts.length === 0 ? (
                    <div className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                      {treatments.length === 0
                        ? 'Sync Heroship products on Treatments first.'
                        : 'No products match this filter.'}
                    </div>
                  ) : (
                    catalogProducts.map((t) => {
                      const row = assignmentMap.get(t.id);
                      const enabled = Boolean(row?.enabled);
                      const base =
                        t.basePrice != null && t.basePrice > 0
                          ? t.basePrice
                          : t.heroshipClinicPrice != null
                            ? t.heroshipClinicPrice
                            : t.monthlyPrice;
                      const sellRaw = row?.customPrice ?? '';
                      const sellNum = sellRaw.trim() === '' ? null : Number(sellRaw);
                      const belowBase =
                        sellNum != null && !Number.isNaN(sellNum) && sellNum < base;

                      return (
                        <div
                          key={t.id}
                          className={`px-3 py-3 sm:px-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 ${
                            enabled ? 'bg-[var(--elevated)]/40' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-[var(--text)] line-clamp-2">
                              {t.name}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                              {t.category}
                              {t.heroshipPharmacyName ? ` · ${t.heroshipPharmacyName}` : ''}
                              {' · '}
                              Base {formatCurrency(base)}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="w-[110px]">
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                disabled={!enabled}
                                placeholder={String(base)}
                                value={sellRaw}
                                onChange={(e) => setProductCustomPrice(t.id, e.target.value)}
                                className={belowBase ? 'border-[var(--status-danger)]' : undefined}
                              />
                              <div className="mt-0.5 text-[10px] text-[var(--muted)]">
                                {belowBase ? 'Below base' : 'Sell price'}
                              </div>
                            </div>
                            <Toggle
                              size="sm"
                              checked={enabled}
                              onChange={(on) => setProductEnabled(t.id, on)}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Payout method">
                    <Select
                      value={form.payoutMethod}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          payoutMethod: e.target.value as FormState['payoutMethod'],
                        }))
                      }
                    >
                      <option value="ach">ACH</option>
                      <option value="paypal">PayPal</option>
                      <option value="wire">Wire</option>
                      <option value="check">Check</option>
                    </Select>
                  </Field>
                  <Field label="Payout email">
                    <Input
                      type="email"
                      value={form.payoutEmail}
                      onChange={(e) => setForm((f) => ({ ...f, payoutEmail: e.target.value }))}
                    />
                  </Field>
                  <Field
                    label="Account fees"
                    hint="Admin sets these in Settings → Affiliates. Commission is the affiliate markup over base price."
                  >
                    <Input
                      value={`${formatCurrency(fees.setupFee)} setup · ${formatCurrency(fees.monthlyFee)} / month`}
                      disabled
                    />
                  </Field>
                </div>

                <Field label="Internal notes">
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Setup fee, subscription terms, SLA notes..."
                  />
                </Field>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--elevated)]/35 p-4 space-y-3">
                  <div className="text-sm font-semibold text-[var(--text)]">Ready to create</div>
                  <ul className="space-y-2 text-sm text-[var(--muted)]">
                    <li className="flex gap-2">
                      <Check className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                      <span>
                        <span className="text-[var(--text)] font-medium">
                          {form.name || 'Affiliate'}
                        </span>{' '}
                        ({form.code || 'CODE'}) · {form.tier} · {form.status}
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <Check className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                      <span>
                        Storefront{' '}
                        <span className="font-mono text-[var(--text)]">{storePreviewHost}</span>
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <Check className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                      <span>
                        {enabledProducts.length} products assigned
                        {customPricedCount ? ` · ${customPricedCount} custom prices` : ''}
                      </span>
                    </li>
                    <li className="flex gap-2">
                      <Check className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                      <span>
                        {formatCurrency(fees.setupFee)} setup · {formatCurrency(fees.monthlyFee)}/mo ·{' '}
                        {form.payoutMethod.toUpperCase()} → {form.payoutEmail || form.email || '—'}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          <aside className="border-t lg:border-t-0 lg:border-l border-[var(--border)] bg-[var(--elevated)]/25 p-5 sm:p-6 space-y-4">
            <div className="text-xs font-medium text-[var(--muted)]">Progress</div>
            <ol className="space-y-3">
              {STEPS.map((label, idx) => {
                const done = idx < step;
                const current = idx === step;
                return (
                  <li key={label} className="flex gap-3">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                        done
                          ? 'bg-gold-gradient text-[#16120B]'
                          : current
                            ? 'border border-[#F5A623] text-[#F5A623]'
                            : 'border border-[var(--border)] text-[var(--muted)]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" /> : idx + 1}
                    </span>
                    <div>
                      <div
                        className={`text-sm ${current ? 'text-[var(--text)] font-medium' : 'text-[var(--muted)]'}`}
                      >
                        {label}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {idx === 0 && (form.name || 'Name & contact')}
                        {idx === 1 && storePreviewHost}
                        {idx === 2 && `${enabledProducts.length} products`}
                        {idx === 3 && `${formatCurrency(fees.setupFee)} · ${form.payoutMethod}`}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--muted)] leading-relaxed">
              Affiliates only get a landing + pricing layer. Intake, physician review, and Heroship
              pharmacy stay on Becoming.
            </div>
          </aside>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[var(--border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Button variant="ghost" onClick={() => (step === 0 ? navigate('/partners') : goBack())}>
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>
          <div className="flex items-center gap-2">
            {step < STEPS.length - 1 ? (
              <Button
                variant="primary"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={goNext}
              >
                Continue
              </Button>
            ) : (
              <Button variant="primary" loading={saving} onClick={() => void submit()}>
                Create affiliate
              </Button>
            )}
          </div>
        </div>
      </Card>
    </PageTransition>
  );
};
