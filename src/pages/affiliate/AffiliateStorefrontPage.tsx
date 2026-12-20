import React, { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, Upload } from 'lucide-react';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { Partner } from '../../types';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, Input, Textarea } from '../../components/ui/Field';
import { Toggle } from '../../components/ui/Toggle';
import { Skeleton } from '../../components/ui/Skeleton';
import { Badge } from '../../components/ui/Badge';
import { ApiClientError } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';
import {
  getPatientStorefrontUrl,
  getStorefrontPreviewUrl,
  getStorefrontProductionHost,
  resolveBrandAssetUrl,
} from '../../utils/storefrontUrl';

interface StorefrontForm {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  accentColor: string;
  supportEmail: string;
  customDomain: string;
  metaTitle: string;
  metaDescription: string;
  isPublished: boolean;
}

const emptyForm: StorefrontForm = {
  brandName: '',
  tagline: '',
  logoUrl: '',
  faviconUrl: '',
  primaryColor: '#0B0B10',
  accentColor: '#F5A623',
  supportEmail: '',
  customDomain: '',
  metaTitle: '',
  metaDescription: '',
  isPublished: false,
};

function normalizeHex(value: string, fallback: string) {
  const raw = value.trim();
  const hex = raw.startsWith('#') ? raw : `#${raw}`;
  return /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : fallback;
}

export const AffiliateStorefrontPage: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [form, setForm] = useState<StorefrontForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await affiliatePortalApi.fetchMyAffiliate();
        if (cancelled) return;
        setPartner(res.data);
        const s = res.data.storefront;
        setForm({
          brandName: s?.brandName || res.data.name || '',
          tagline: s?.tagline || '',
          logoUrl: s?.logoUrl || '',
          faviconUrl: s?.faviconUrl || '',
          primaryColor: s?.primaryColor || '#0B0B10',
          accentColor: s?.accentColor || '#F5A623',
          supportEmail: s?.supportEmail || res.data.email || '',
          customDomain: s?.customDomain || '',
          metaTitle: s?.metaTitle || '',
          metaDescription: s?.metaDescription || '',
          isPublished: Boolean(s?.isPublished),
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load storefront');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = <K extends keyof StorefrontForm>(key: K, value: StorefrontForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const subdomain = partner?.storefront?.subdomain || partner?.code?.toLowerCase() || '';
  const previewUrl = useMemo(() => {
    const url = new URL(getStorefrontPreviewUrl(subdomain, true));
    if (form.brandName.trim()) url.searchParams.set('bn', form.brandName.trim());
    if (form.tagline.trim()) url.searchParams.set('tag', form.tagline.trim());
    url.searchParams.set('pc', normalizeHex(form.primaryColor, '#0B0B10'));
    url.searchParams.set('ac', normalizeHex(form.accentColor, '#F5A623'));
    if (form.logoUrl.trim()) url.searchParams.set('logo', form.logoUrl.trim());
    url.searchParams.set('v', String(previewKey));
    return url.toString();
  }, [subdomain, form.brandName, form.tagline, form.primaryColor, form.accentColor, form.logoUrl, previewKey]);
  const liveUrl = useMemo(
    () => getPatientStorefrontUrl(subdomain, form.customDomain, !form.isPublished),
    [subdomain, form.customDomain, form.isPublished]
  );
  const productionHost = getStorefrontProductionHost(subdomain, form.customDomain);
  const assignedCount = (partner?.products || []).filter((p) => p.enabled).length;

  const handleSave = async () => {
    if (!form.brandName.trim()) {
      addToast({
        title: 'Brand name required',
        description: 'Enter the name patients will see on your storefront.',
        variant: 'warning',
      });
      return;
    }
    const primaryColor = normalizeHex(form.primaryColor, '');
    const accentColor = normalizeHex(form.accentColor, '');
    if (!primaryColor || !accentColor) {
      addToast({
        title: 'Use 6-digit hex colors',
        description: 'Primary and accent colors should look like #0B0B10.',
        variant: 'warning',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await affiliatePortalApi.updateMyStorefront({
        brandName: form.brandName.trim(),
        tagline: form.tagline.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        faviconUrl: form.faviconUrl.trim() || form.logoUrl.trim() || null,
        primaryColor,
        accentColor,
        supportEmail: form.supportEmail.trim() || null,
        customDomain: form.customDomain.trim() || null,
        metaTitle: form.metaTitle.trim() || null,
        metaDescription: form.metaDescription.trim() || null,
        isPublished: form.isPublished,
      });
      setPartner(res.data);
      setPreviewKey((k) => k + 1);
      addToast({
        title: 'Storefront saved',
        description: form.isPublished
          ? 'Your branded shop is live for patients.'
          : 'Saved as draft. Publish when you are ready.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save storefront',
        description: err instanceof ApiClientError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await affiliatePortalApi.uploadMyLogo(file);
      setPartner(res.data);
      setForm((f) => ({ ...f, logoUrl: res.data.storefront?.logoUrl || f.logoUrl }));
      setPreviewKey((k) => k + 1);
      addToast({ title: 'Logo uploaded', variant: 'success' });
    } catch (err) {
      addToast({
        title: 'Could not upload logo',
        description: err instanceof ApiClientError ? err.message : 'Try a JPG or PNG under 5MB.',
        variant: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-6xl">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !partner) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load storefront</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Storefront</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your shop is a separate website. Branding and assigned products appear there.
            Prices come from the Products page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={form.isPublished ? 'gold' : 'neutral'}>
            {form.isPublished ? 'Published' : 'Draft'}
          </Badge>
          <Badge variant="neutral">{assignedCount} products live</Badge>
          <Button variant="primary" loading={saving} onClick={handleSave}>
            Save storefront
          </Button>
        </div>
      </div>

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="text-xs text-[var(--muted)]">Demo shop URL</div>
          <div className="mt-1 text-sm font-mono truncate">{liveUrl}</div>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Production opens on the affiliate domain: {productionHost || 'set a custom domain'}
          </p>
        </div>
        {partner?.status === 'Active' && partner.setupFeePaid !== false ? (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              leftIcon={<Copy className="w-4 h-4" />}
              onClick={async () => {
                await navigator.clipboard.writeText(liveUrl);
                addToast({ title: 'Link copied', variant: 'success' });
              }}
            >
              Copy link
            </Button>
            <a
              href={liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border)] px-4 text-sm font-medium hover:bg-[var(--elevated)]"
            >
              Open shop <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <p className="text-xs text-[var(--muted)]">
            The storefront opens after the setup fee is paid and admin approval.
          </p>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 space-y-4">
          <Field label="Brand name">
            <Input
              value={form.brandName}
              onChange={(e) => setField('brandName', e.target.value)}
              placeholder="Your clinic brand"
            />
          </Field>
          <Field label="Tagline">
            <Textarea
              value={form.tagline}
              onChange={(e) => setField('tagline', e.target.value)}
              placeholder="Short line under your brand"
              rows={2}
            />
          </Field>
          <Field label="Logo">
            <div className="flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={resolveBrandAssetUrl(form.logoUrl)}
                  alt=""
                  className="h-12 w-12 rounded-lg object-cover border border-[var(--border)]"
                />
              ) : (
                <div
                  className="h-12 w-12 rounded-lg flex items-center justify-center text-sm font-semibold"
                  style={{ background: form.accentColor, color: '#111' }}
                >
                  {(form.brandName || 'B').slice(0, 1).toUpperCase()}
                </div>
              )}
              <label className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border)] px-4 text-sm cursor-pointer hover:bg-[var(--elevated)]">
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading…' : 'Upload logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleLogoFile(e.target.files?.[0])}
                />
              </label>
            </div>
          </Field>
          <Field label="Logo URL">
            <Input
              value={form.logoUrl}
              onChange={(e) => setField('logoUrl', e.target.value)}
              placeholder="https://... or /assets/affiliates/..."
            />
          </Field>
          <Field label="Favicon URL" hint="Leave blank to use the logo as the browser icon.">
            <div className="flex gap-2">
              <Input
                value={form.faviconUrl}
                onChange={(e) => setField('faviconUrl', e.target.value)}
                placeholder="https://... or /assets/affiliates/..."
              />
              <Button
                variant="secondary"
                type="button"
                onClick={() => setField('faviconUrl', form.logoUrl)}
              >
                Use logo
              </Button>
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Primary color">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setField('primaryColor', e.target.value)}
                  className="h-10 w-12 rounded-lg border border-[var(--border)] bg-transparent cursor-pointer"
                />
                <Input
                  value={form.primaryColor}
                  onChange={(e) => setField('primaryColor', e.target.value)}
                />
              </div>
            </Field>
            <Field label="Accent color">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.accentColor}
                  onChange={(e) => setField('accentColor', e.target.value)}
                  className="h-10 w-12 rounded-lg border border-[var(--border)] bg-transparent cursor-pointer"
                />
                <Input
                  value={form.accentColor}
                  onChange={(e) => setField('accentColor', e.target.value)}
                />
              </div>
            </Field>
          </div>
          <div
            className="rounded-2xl overflow-hidden border border-[var(--border)]"
            style={{ background: normalizeHex(form.primaryColor, '#0B0B10') }}
          >
            <div className="p-4 flex items-center gap-3">
              {form.logoUrl ? (
                <img
                  src={resolveBrandAssetUrl(form.logoUrl)}
                  alt=""
                  className="h-10 w-10 rounded-lg object-cover bg-white/10"
                />
              ) : (
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-sm font-semibold"
                  style={{
                    background: normalizeHex(form.accentColor, '#F5A623'),
                    color: '#16120B',
                  }}
                >
                  {(form.brandName || 'B').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-sm font-semibold text-white">{form.brandName || 'Brand name'}</div>
                <div className="text-xs text-white/70">{form.tagline || 'Tagline preview'}</div>
              </div>
            </div>
            <div className="px-4 pb-4">
              <span
                className="inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold"
                style={{
                  background: normalizeHex(form.accentColor, '#F5A623'),
                  color: '#16120B',
                }}
              >
                Accent button
              </span>
            </div>
          </div>
          <Field label="SEO title">
            <Input
              value={form.metaTitle}
              onChange={(e) => setField('metaTitle', e.target.value)}
              placeholder={form.brandName || 'Browser tab title'}
            />
          </Field>
          <Field label="SEO description">
            <Textarea
              value={form.metaDescription}
              onChange={(e) => setField('metaDescription', e.target.value)}
              placeholder="Short description for search and social previews"
              rows={2}
            />
          </Field>
          <Field label="Support email">
            <Input
              type="email"
              value={form.supportEmail}
              onChange={(e) => setField('supportEmail', e.target.value)}
              placeholder="support@yourbrand.com"
            />
          </Field>
          <Field
            label="Custom domain"
            hint={
              subdomain
                ? `Production shop domain. Default: ${getStorefrontProductionHost(subdomain)}`
                : undefined
            }
          >
            <Input
              value={form.customDomain}
              onChange={(e) => setField('customDomain', e.target.value)}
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
              checked={form.isPublished}
              disabled={partner?.status !== 'Active' || partner.setupFeePaid === false}
              onChange={(v) => setField('isPublished', v)}
            />
          </div>
        </Card>

        <Card className="lg:col-span-3 space-y-3 p-0 overflow-hidden">
          <div className="px-5 pt-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium">Live shop preview</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Color, name, tagline, and logo preview live. Save to publish SEO, favicon, and domain settings.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setPreviewKey((k) => k + 1)}>
              Refresh
            </Button>
          </div>
          <iframe
            key={previewKey}
            title="Storefront preview"
            src={previewUrl}
            className="w-full h-[640px] border-t border-[var(--border)] bg-white"
          />
        </Card>
      </div>
    </PageTransition>
  );
};
