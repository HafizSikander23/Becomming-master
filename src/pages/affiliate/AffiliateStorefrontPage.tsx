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
  primaryColor: string;
  accentColor: string;
  supportEmail: string;
  customDomain: string;
  isPublished: boolean;
}

const emptyForm: StorefrontForm = {
  brandName: '',
  tagline: '',
  logoUrl: '',
  primaryColor: '#0B0B10',
  accentColor: '#F5A623',
  supportEmail: '',
  customDomain: '',
  isPublished: false,
};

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
          primaryColor: s?.primaryColor || '#0B0B10',
          accentColor: s?.accentColor || '#F5A623',
          supportEmail: s?.supportEmail || res.data.email || '',
          customDomain: s?.customDomain || '',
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
  const previewUrl = useMemo(
    () => getStorefrontPreviewUrl(subdomain, !form.isPublished),
    [subdomain, form.isPublished]
  );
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
    setSaving(true);
    try {
      const res = await affiliatePortalApi.updateMyStorefront({
        brandName: form.brandName.trim(),
        tagline: form.tagline.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        primaryColor: form.primaryColor,
        accentColor: form.accentColor,
        supportEmail: form.supportEmail.trim() || null,
        customDomain: form.customDomain.trim() || null,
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
                Draft shops stay hidden from patients. Preview still works for you.
              </div>
            </div>
            <Toggle
              checked={form.isPublished}
              onChange={(v) => setField('isPublished', v)}
            />
          </div>
        </Card>

        <Card className="lg:col-span-3 space-y-3 p-0 overflow-hidden">
          <div className="px-5 pt-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium">Live shop preview</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Save branding, then refresh. Catalog and prices update from your assigned products.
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
