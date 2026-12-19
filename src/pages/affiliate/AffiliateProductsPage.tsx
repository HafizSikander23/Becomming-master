import React, { useEffect, useMemo, useState } from 'react';
import { Package, Save } from 'lucide-react';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { Partner, PartnerProductAssignment } from '../../types';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { SearchInput } from '../../components/ui/SearchInput';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/format';
import { ApiClientError } from '../../api/client';
import { useAppStore } from '../../store/useAppStore';

type PriceDraft = Record<string, string>;

function baseFor(p: PartnerProductAssignment) {
  return Number(p.basePrice ?? p.clinicPrice ?? 0);
}

export const AffiliateProductsPage: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [draft, setDraft] = useState<PriceDraft>({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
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
        const products = (res.data.products || []).filter((p) => p.enabled);
        setPartner({ ...res.data, products });
        const next: PriceDraft = {};
        for (const p of products) {
          next[p.productId] = p.customPrice != null ? String(p.customPrice) : '';
        }
        setDraft(next);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load products');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const products = partner?.products || [];

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category || 'Other'));
    return ['ALL', ...Array.from(set).sort()];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'ALL' && (p.category || 'Other') !== category) return false;
      if (!q) return true;
      return (
        (p.productName || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.pharmacyName || '').toLowerCase().includes(q)
      );
    });
  }, [products, search, category]);

  const dirtyCount = useMemo(() => {
    let n = 0;
    for (const p of products) {
      const raw = draft[p.productId] ?? '';
      const next = raw.trim() === '' ? null : Number(raw);
      const prev = p.customPrice;
      if (next !== prev && !(next == null && prev == null)) {
        if (next == null || Number.isFinite(next)) n += 1;
      }
    }
    return n;
  }, [products, draft]);

  const invalidIds = useMemo(() => {
    const bad = new Set<string>();
    for (const p of products) {
      const raw = draft[p.productId] ?? '';
      if (raw.trim() === '') continue;
      const num = Number(raw);
      if (!Number.isFinite(num) || num < baseFor(p)) bad.add(p.productId);
    }
    return bad;
  }, [products, draft]);

  const avgMarkup = useMemo(() => {
    const priced = products.filter((p) => p.customPrice != null);
    if (!priced.length) return 0;
    const sum = priced.reduce((s, p) => {
      const base = baseFor(p);
      return s + ((Number(p.customPrice) - base) / (base || 1)) * 100;
    }, 0);
    return Math.round((sum / priced.length) * 10) / 10;
  }, [products]);

  const handleSave = async () => {
    if (!partner || invalidIds.size > 0 || dirtyCount === 0) return;
    setSaving(true);
    try {
      const prices = products.map((p) => {
        const raw = draft[p.productId] ?? '';
        return {
          productId: p.productId,
          customPrice: raw.trim() === '' ? null : Number(raw),
        };
      });
      const res = await affiliatePortalApi.updateMyPrices(prices);
      const enabled = (res.data.products || []).filter((p) => p.enabled);
      setPartner({ ...res.data, products: enabled });
      const next: PriceDraft = {};
      for (const p of enabled) {
        next[p.productId] = p.customPrice != null ? String(p.customPrice) : '';
      }
      setDraft(next);
      addToast({
        title: 'Prices updated',
        description: 'Your storefront sell prices were saved.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save prices',
        description: err instanceof ApiClientError ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-6xl">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !partner) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load products</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            These are the products on your public storefront. Set sell prices at or above base — blank uses base.
          </p>
        </div>
        <Button
          variant="primary"
          loading={saving}
          disabled={dirtyCount === 0 || invalidIds.size > 0}
          onClick={handleSave}
          leftIcon={<Save className="w-4 h-4" />}
        >
          Save prices{dirtyCount > 0 ? ` (${dirtyCount})` : ''}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Package className="w-4 h-4 text-[#F5A623]" />
            Assigned
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{products.length}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Custom priced</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">
            {products.filter((p) => p.customPrice != null).length}
          </div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Avg markup</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-[#F5A623]">
            {avgMarkup}%
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search products, category, pharmacy..."
          className="w-full"
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                category === c
                  ? 'border-[#F5A623]/40 bg-[#F5A623]/12 text-[var(--text)] font-medium'
                  : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {c === 'ALL' ? 'All categories' : c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.length === 0 ? (
          <Card className="sm:col-span-2 xl:col-span-3">
            <div className="py-10 text-center text-sm text-[var(--muted)]">
              {products.length === 0
                ? 'No products assigned yet. Ask Becoming ops to enable your catalog.'
                : 'No products match this filter.'}
            </div>
          </Card>
        ) : (
          filtered.map((p) => {
            const base = baseFor(p);
            const raw = draft[p.productId] ?? '';
            const invalid = invalidIds.has(p.productId);
            const sellNum = raw.trim() === '' ? null : Number(raw);
            const margin =
              sellNum != null && Number.isFinite(sellNum) ? sellNum - base : null;
            const displayPrice = sellNum != null && Number.isFinite(sellNum) ? sellNum : base;

            return (
              <Card key={p.productId} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="neutral">{p.category || 'Treatment'}</Badge>
                  {p.customPrice != null ? (
                    <Badge variant="gold">Custom</Badge>
                  ) : (
                    <Badge variant="neutral">Base</Badge>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold leading-snug line-clamp-2">
                    {p.productName || p.productId}
                  </h3>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {p.pharmacyName || 'Heroship pharmacy'} · Base {formatCurrency(base)}
                  </p>
                </div>
                {p.shortDescription && (
                  <p className="text-xs text-[var(--muted)] line-clamp-2">{p.shortDescription}</p>
                )}
                <div className="mt-auto rounded-xl bg-[var(--elevated)]/60 border border-[var(--border)] p-3 space-y-2">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
                        Customer sees
                      </div>
                      <div className="text-lg font-semibold tabular-nums">
                        {formatCurrency(displayPrice)}
                      </div>
                    </div>
                    {margin != null && !invalid && (
                      <div className="text-right text-[11px] text-[var(--muted)]">
                        Commission
                        <div className="font-medium text-[var(--status-success)] tabular-nums">
                          {formatCurrency(margin)}
                        </div>
                      </div>
                    )}
                  </div>
                  <Field label="Your sell price" error={invalid ? 'Must be ≥ base' : undefined}>
                    <Input
                      type="number"
                      min={base}
                      step="0.01"
                      placeholder={String(base)}
                      value={raw}
                      error={invalid}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [p.productId]: e.target.value }))
                      }
                    />
                  </Field>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </PageTransition>
  );
};
