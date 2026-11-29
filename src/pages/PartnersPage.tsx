import React, { useEffect, useMemo, useState } from 'react';
import { Building2, MoreHorizontal, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { US_STATES } from '../data/mockData';
import type { Partner, PartnerStatus, PartnerTier } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Drawer } from '../components/ui/Drawer';
import { Dropdown } from '../components/ui/Dropdown';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { formatCurrency, formatDate, formatRelativeTime } from '../utils/format';
import { Field, Input, Textarea } from '../components/ui/Field';

interface PartnerForm {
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
  commissionRate: number;
  payoutMethod: 'ach' | 'paypal' | 'wire' | 'check';
  payoutEmail: string;
}

const EMPTY: PartnerForm = {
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
  commissionRate: 10,
  payoutMethod: 'ach',
  payoutEmail: '',
};

export const PartnersPage: React.FC = () => {
  const partners = useAppStore((s) => s.partners);
  const partnersLoading = useAppStore((s) => s.partnersLoading);
  const fetchPartners = useAppStore((s) => s.fetchPartners);
  const addPartner = useAppStore((s) => s.addPartner);
  const updatePartner = useAppStore((s) => s.updatePartner);
  const deletePartner = useAppStore((s) => s.deletePartner);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PartnerForm>(EMPTY);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchPartners();
  }, [fetchPartners, authMode]);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return partners.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (tierFilter !== 'ALL' && p.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.contactName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q)
      );
    });
  }, [partners, debounced, statusFilter, tierFilter]);

  const stats = useMemo(() => {
    const active = partners.filter((p) => p.status === 'Active');
    return {
      total: partners.length,
      active: active.length,
      revenue: active.reduce((sum, p) => sum + p.monthlyRevenue, 0),
      referred: partners.reduce((sum, p) => sum + p.patientsReferred, 0),
    };
  }, [partners]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setDrawerOpen(true);
  };

  const openEdit = (partner: Partner) => {
    setEditingId(partner.id);
    setForm({
      name: partner.name,
      code: partner.code,
      contactName: partner.contactName,
      email: partner.email,
      phone: partner.phone,
      city: partner.city,
      state: partner.state,
      status: partner.status,
      tier: partner.tier,
      contractStart: String(partner.contractStart).slice(0, 10),
      notes: partner.notes ?? '',
      brandName: partner.storefront?.brandName ?? partner.name,
      subdomain:
        partner.storefront?.subdomain ??
        partner.code.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      customDomain: partner.storefront?.customDomain ?? '',
      logoUrl: partner.storefront?.logoUrl ?? '',
      accentColor: partner.storefront?.accentColor ?? '#F5A623',
      primaryColor: partner.storefront?.primaryColor ?? '#0B0B10',
      commissionRate: partner.commission?.defaultRate ?? 10,
      payoutMethod: partner.account?.payoutMethod ?? 'ach',
      payoutEmail: partner.account?.payoutEmail ?? partner.email,
    });
    setDrawerOpen(true);
  };

  const buildPayload = () => {
    const subdomain =
      form.subdomain.trim() || form.code.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    return {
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
        defaultType: 'percentage' as const,
        defaultRate: form.commissionRate,
        rules: [],
      },
      domains: form.customDomain.trim()
        ? [{ host: form.customDomain.trim().toLowerCase(), type: 'custom' as const }]
        : undefined,
    };
  };

  const save = async () => {
    if (!form.name.trim() || !form.code.trim() || !form.email.trim()) return;
    setSaving(true);
    try {
      const payload = buildPayload();
      if (editingId) {
        await updatePartner(editingId, payload);
      } else {
        await addPartner(payload);
      }
      setDrawerOpen(false);
    } catch {
      // toast in store
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<Partner>[] = [
    {
      key: 'name',
      header: 'Partner',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="min-w-0">
          <div className="font-medium text-[var(--text)] truncate">{r.name}</div>
          <div className="text-xs text-[var(--muted)] font-mono">{r.code}</div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (r) => (
        <div>
          <div className="text-sm text-[var(--text)]">{r.contactName}</div>
          <div className="text-xs text-[var(--muted)]">{r.email}</div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (r) => (
        <span className="text-sm text-[var(--muted)]">
          {r.city}, {r.state}
        </span>
      ),
    },
    {
      key: 'tier',
      header: 'Tier',
      render: (r) => <Badge variant={getStatusBadgeVariant(r.tier)}>{r.tier}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <Badge variant={getStatusBadgeVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'revenue',
      header: 'Monthly',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.monthlyRevenue,
      render: (r) => (
        <span className="tabular-nums font-medium">{formatCurrency(r.monthlyRevenue)}</span>
      ),
    },
    {
      key: 'referred',
      header: 'Referred',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.patientsReferred,
      render: (r) => <span className="tabular-nums">{r.patientsReferred}</span>,
    },
    {
      key: 'activity',
      header: 'Last Activity',
      sortable: true,
      sortValue: (r) => r.lastActivityAt,
      render: (r) => (
        <span className="text-xs text-[var(--muted)]">{formatRelativeTime(r.lastActivityAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <Dropdown
          align="right"
          trigger={
            <button
              type="button"
              aria-label={`Actions for ${r.name}`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--elevated)] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          }
          items={[
            {
              label: 'Edit Partner',
              onClick: () => openEdit(r),
              disabled: !can('partners', 'edit'),
            },
            { divider: true, label: '', onClick: () => undefined },
            {
              label: 'Remove',
              danger: true,
              icon: <Trash2 className="w-4 h-4" />,
              onClick: () => setDeleteId(r.id),
              disabled: !can('partners', 'delete'),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Affiliates
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Storefronts, domains, branding, payout accounts, and commission rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {can('partners', 'create') && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
              Add Affiliate
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Affiliates', value: stats.total },
          { label: 'Active', value: stats.active },
          { label: 'Patients Referred', value: stats.referred },
          { label: 'Active MRR', value: formatCurrency(stats.revenue) },
        ].map((s) => (
          <Card key={s.label} padding="sm" className="!p-4">
            <div className="text-xs text-[var(--muted)]">{s.label}</div>
            <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{s.value}</div>
          </Card>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search partners by name, code, contact, or state..."
          className="flex-1"
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[150px]"
        >
          <option value="ALL">All Statuses</option>
          {['Active', 'Pending', 'Paused', 'Churned'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by tier"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[150px]"
        >
          <option value="ALL">All Tiers</option>
          {['Strategic', 'Growth', 'Emerging'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        loading={partnersLoading}
        emptyTitle="No affiliates found"
        emptyDescription="Adjust filters or create an affiliate with storefront and commission settings."
        emptyActionLabel={can('partners', 'create') ? 'Add Affiliate' : undefined}
        onEmptyAction={can('partners', 'create') ? openCreate : undefined}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? 'Edit Affiliate' : 'Add Affiliate'}
        subtitle="Storefront, branding, payout account & commission"
        width="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void save()} loading={saving}>
              {editingId ? 'Save Changes' : 'Create Affiliate'}
            </Button>
          </>
        }
      >
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[var(--muted)] mb-3">
              <Building2 className="w-4 h-4" />
              Organization
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Affiliate Name *">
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
              <Field label="Code *">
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
              <Field label="Contact Name">
                <Input
                  value={form.contactName}
                  onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))}
                />
              </Field>
              <Field label="Email *">
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
              </Field>
              <Field label="Phone">
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </Field>
              <Field label="City">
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
              <Field label="Contract Start">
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
                  {['Active', 'Pending', 'Paused', 'Churned'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tier">
                <Select
                  value={form.tier}
                  onChange={(e) => setForm((f) => ({ ...f, tier: e.target.value as PartnerTier }))}
                >
                  {['Strategic', 'Growth', 'Emerging'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--muted)] mb-3">
              Storefront & branding
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Brand Name">
                <Input
                  value={form.brandName}
                  onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))}
                />
              </Field>
              <Field label="Subdomain *" hint="yourname.becoming.health">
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
              <Field label="Custom Domain">
                <Input
                  value={form.customDomain}
                  onChange={(e) => setForm((f) => ({ ...f, customDomain: e.target.value }))}
                  placeholder="shop.equinox.com"
                />
              </Field>
              <Field label="Logo URL">
                <Input
                  value={form.logoUrl}
                  onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </Field>
              <Field label="Primary Color">
                <Input
                  value={form.primaryColor}
                  onChange={(e) => setForm((f) => ({ ...f, primaryColor: e.target.value }))}
                />
              </Field>
              <Field label="Accent Color">
                <Input
                  value={form.accentColor}
                  onChange={(e) => setForm((f) => ({ ...f, accentColor: e.target.value }))}
                />
              </Field>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--muted)] mb-3">
              Payout account & commission
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Payout Method">
                <Select
                  value={form.payoutMethod}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      payoutMethod: e.target.value as PartnerForm['payoutMethod'],
                    }))
                  }
                >
                  <option value="ach">ACH</option>
                  <option value="paypal">PayPal</option>
                  <option value="wire">Wire</option>
                  <option value="check">Check</option>
                </Select>
              </Field>
              <Field label="Payout Email">
                <Input
                  type="email"
                  value={form.payoutEmail}
                  onChange={(e) => setForm((f) => ({ ...f, payoutEmail: e.target.value }))}
                />
              </Field>
              <Field label="Default Commission %">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={form.commissionRate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, commissionRate: Number(e.target.value) }))
                  }
                />
              </Field>
            </div>
          </div>

          <Field label="Notes" hint={editingId ? `Since ${formatDate(form.contractStart)}` : undefined}>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Contract notes, SLA expectations..."
            />
          </Field>
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Remove affiliate?"
        description="This removes the affiliate, storefront settings, and commission rules. Historical referrals remain on patient records."
        confirmLabel="Remove"
        onConfirm={() => {
          if (!deleteId) return;
          void deletePartner(deleteId).finally(() => setDeleteId(null));
        }}
      />
    </PageTransition>
  );
};
