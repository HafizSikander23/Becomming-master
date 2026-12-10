import React, { useEffect, useState } from 'react';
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
  const previewHost =
    form.customDomain.trim() || (subdomain ? `${subdomain}.becoming.health` : 'your-brand.becoming.health');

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
      addToast({
        title: 'Storefront saved',
        description: form.isPublished ? 'Your branding is published.' : 'Saved as draft.',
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

  if (loading) {
    return (
      <div className="space-y-4 max-w-5xl">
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
    <PageTransition className="space-y-6 max-w-5xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Storefront</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Update brand name, colors, logo, and publish status. Subdomain is managed by Becoming.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={form.isPublished ? 'gold' : 'neutral'}>
            {form.isPublished ? 'Published' : 'Draft'}
          </Badge>
          <Button variant="primary" loading={saving} onClick={handleSave}>
            Save storefront
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3 space-y-4">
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
          <Field label="Logo URL">
            <Input
              value={form.logoUrl}
              onChange={(e) => setField('logoUrl', e.target.value)}
              placeholder="https://..."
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
            hint={subdomain ? `Default: ${subdomain}.becoming.health` : undefined}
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
                When off, branding is saved as draft only.
              </div>
            </div>
            <Toggle
              checked={form.isPublished}
              onChange={(v) => setField('isPublished', v)}
            />
          </div>
        </Card>

        <Card className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-medium text-[var(--muted)]">Live preview</h2>
          <div
            className="rounded-2xl border border-[var(--border)] p-5 overflow-hidden min-h-[220px]"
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
                  {(form.brandName || 'B').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 text-white">
                <div className="font-semibold truncate">{form.brandName || 'Partner brand'}</div>
                <div className="text-xs text-white/65 truncate">
                  {form.tagline || 'Storefront preview'}
                </div>
              </div>
            </div>
            <div className="mt-4 text-xs text-white/55 font-mono truncate">{previewHost}</div>
            <button
              type="button"
              className="mt-4 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium"
              style={{ background: form.accentColor, color: '#111' }}
            >
              Get started
            </button>
          </div>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            Public landing pages will use this branding. Intake, PayPal, physician review, and
            Heroship fulfillment stay on Becoming’s stack.
          </p>
        </Card>
      </div>
    </PageTransition>
  );
};
