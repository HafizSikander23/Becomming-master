import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MoreHorizontal, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { US_STATES } from '../data/mockData';
import type { Partner, PartnerProductAssignment, PartnerStatus, PartnerTier } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterChips, type ActiveFilterChip } from '../components/ui/FilterChips';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Drawer } from '../components/ui/Drawer';
import { Dropdown } from '../components/ui/Dropdown';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';
import { formatCurrency, formatDate, formatRelativeTime } from '../utils/format';
import { Field, Input, Textarea } from '../components/ui/Field';
import { getPatientStorefrontUrl, getStorefrontRootDomain } from '../utils/storefrontUrl';

interface ProductAssignRow {
  productId: string;
  enabled: boolean;
  customPrice: string; // empty = use base
}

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
  productAssignments: ProductAssignRow[];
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
  productAssignments: [],
};

function assignmentsFromPartner(
  products: PartnerProductAssignment[] | undefined,
  productIds: string[] | undefined
): ProductAssignRow[] {
  if (products?.length) {
    return products.map((p) => ({
      productId: p.productId,
      enabled: p.enabled !== false,
      customPrice: p.customPrice != null ? String(p.customPrice) : '',
    }));
  }
  return (productIds || []).map((productId) => ({
    productId,
    enabled: true,
    customPrice: '',
  }));
}

export const PartnersPage: React.FC = () => {
  const navigate = useNavigate();
  const partners = useAppStore((s) => s.partners);
  const partnersLoading = useAppStore((s) => s.partnersLoading);
  const fetchPartners = useAppStore((s) => s.fetchPartners);
  const updatePartner = useAppStore((s) => s.updatePartner);
  const deletePartner = useAppStore((s) => s.deletePartner);
  const treatments = useAppStore((s) => s.treatments);
  const fetchTreatments = useAppStore((s) => s.fetchTreatments);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [setupFilter, setSetupFilter] = useState('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PartnerForm>(EMPTY);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [statusPartner, setStatusPartner] = useState<Partner | null>(null);
  const [nextStatus, setNextStatus] = useState<PartnerStatus>('Pending');
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showAssignedOnly, setShowAssignedOnly] = useState(false);

  useEffect(() => {
    void fetchPartners();
  }, [fetchPartners, authMode]);

  useEffect(() => {
    if (drawerOpen) void fetchTreatments();
  }, [drawerOpen, fetchTreatments, authMode]);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return partners.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (tierFilter !== 'ALL' && p.tier !== tierFilter) return false;
      if (setupFilter === 'UNPAID' && p.setupFeePaid !== false) return false;
      if (setupFilter === 'PAID' && p.setupFeePaid === false) return false;
      if (!q) return true;
      return [
        p.name,
        p.code,
        p.contactName,
        p.email,
        p.phone,
        p.city,
        p.state,
        p.storefront?.brandName,
        p.storefront?.subdomain,
        p.storefront?.customDomain,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [partners, debounced, statusFilter, tierFilter, setupFilter]);

  const filterChips: ActiveFilterChip[] = useMemo(() => {
    const list: ActiveFilterChip[] = [];
    if (statusFilter !== 'ALL') {
      list.push({
        key: 'status',
        label: 'Status',
        value: statusFilter,
        onRemove: () => setStatusFilter('ALL'),
      });
    }
    if (tierFilter !== 'ALL') {
      list.push({
        key: 'tier',
        label: 'Tier',
        value: tierFilter,
        onRemove: () => setTierFilter('ALL'),
      });
    }
    if (setupFilter !== 'ALL') {
      list.push({
        key: 'setup',
        label: 'Setup fee',
        value: setupFilter === 'UNPAID' ? 'Unpaid' : 'Paid',
        onRemove: () => setSetupFilter('ALL'),
      });
    }
    if (debounced.trim()) {
      list.push({
        key: 'search',
        label: 'Search',
        value: debounced.trim(),
        onRemove: () => setSearch(''),
      });
    }
    return list;
  }, [statusFilter, tierFilter, setupFilter, debounced]);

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
    navigate('/partners/new');
  };

  const openStatus = (partner: Partner) => {
    setStatusPartner(partner);
    setNextStatus(partner.status);
  };

  const saveStatus = async () => {
    if (!statusPartner) return;
    if (nextStatus === statusPartner.status) {
      setStatusPartner(null);
      return;
    }
    setStatusSaving(true);
    try {
      await updatePartner(statusPartner.id, { status: nextStatus });
      setStatusPartner(null);
    } catch {
      // toast in store
    } finally {
      setStatusSaving(false);
    }
  };

  const openEdit = (partner: Partner) => {
    setEditingId(partner.id);
    setProductSearch('');
    setShowAssignedOnly(Boolean(partner.products?.length || partner.productIds?.length));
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
      productAssignments: assignmentsFromPartner(partner.products, partner.productIds),
    });
    setDrawerOpen(true);
  };

  const assignmentMap = useMemo(() => {
    const map = new Map<string, ProductAssignRow>();
    form.productAssignments.forEach((row) => map.set(row.productId, row));
    return map;
  }, [form.productAssignments]);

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
      .slice(0, 80);
  }, [treatments, productSearch, showAssignedOnly, assignmentMap]);

  const enabledProductCount = form.productAssignments.filter((p) => p.enabled).length;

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
        productAssignments: [
          ...f.productAssignments,
          { productId, enabled: true, customPrice },
        ],
      };
    });
  };

  const buildPayload = () => {
    const subdomain =
      form.subdomain.trim() || form.code.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const products = form.productAssignments
      .filter((p) => p.enabled)
      .map((p) => ({
        productId: p.productId,
        enabled: true as const,
        customPrice: p.customPrice.trim() === '' ? null : Number(p.customPrice),
      }));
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
      products,
      productIds: products.map((p) => p.productId),
    };
  };

  const save = async () => {
    if (!editingId || !form.name.trim() || !form.code.trim() || !form.email.trim()) return;
    setSaving(true);
    try {
      const payload = buildPayload();
      await updatePartner(editingId, payload);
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
      key: 'products',
      header: 'Products',
      sortable: true,
      sortValue: (r) => r.products?.filter((p) => p.enabled).length ?? r.productIds?.length ?? 0,
      render: (r) => {
        const count = r.products?.filter((p) => p.enabled).length ?? r.productIds?.length ?? 0;
        const priced = r.products?.filter((p) => p.enabled && p.customPrice != null).length ?? 0;
        return (
          <div className="text-sm">
            <div className="font-medium text-[var(--text)] tabular-nums">{count} assigned</div>
            <div className="text-xs text-[var(--muted)]">{priced} custom prices</div>
          </div>
        );
      },
    },
    {
      key: 'storefront',
      header: 'Storefront',
      render: (r) => {
        const published = Boolean(r.storefront?.isPublished);
        const url = getPatientStorefrontUrl(
          r.storefront?.subdomain,
          r.storefront?.customDomain,
          !published
        );
        return (
          <div className="text-sm">
            <Badge variant={published ? 'gold' : 'neutral'}>{published ? 'Live' : 'Draft'}</Badge>
            {r.setupFeePaid === false ? (
              <div className="mt-1 text-xs text-[var(--muted)]">Pay setup first</div>
            ) : (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-xs text-[#F5A623] hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                Open shop ↗
              </a>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={getStatusBadgeVariant(r.status)}>{r.status}</Badge>
          {r.setupFeePaid === false && <Badge variant="warning">Setup unpaid</Badge>}
        </div>
      ),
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
              label: 'Edit affiliate',
              icon: <Pencil className="w-4 h-4" />,
              onClick: () => openEdit(r),
              disabled: !can('partners', 'edit'),
            },
            {
              label: 'Update status',
              icon: <RefreshCw className="w-4 h-4" />,
              onClick: () => openStatus(r),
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

      <div className="flex flex-col gap-2">
        <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search affiliates by name, code, contact, city, state, or store..."
            className="flex-1"
          />
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[150px]"
          >
            <option value="ALL">All statuses</option>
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
            <option value="ALL">All tiers</option>
            {['Strategic', 'Growth', 'Emerging'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by setup fee"
            value={setupFilter}
            onChange={(e) => setSetupFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[160px]"
          >
            <option value="ALL">All setup fees</option>
            <option value="PAID">Setup paid</option>
            <option value="UNPAID">Setup unpaid</option>
          </Select>
        </div>
        <FilterChips
          chips={filterChips}
          onClearAll={() => {
            setSearch('');
            setStatusFilter('ALL');
            setTierFilter('ALL');
            setSetupFilter('ALL');
          }}
        />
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
        title="Edit Affiliate"
        subtitle="Storefront, branding, product assignment & commission"
        width="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void save()} loading={saving}>
              Save Changes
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
              <Field label="Subdomain *" hint={`yourname.${getStorefrontRootDomain()}`}>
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
              <Field
                label="Commission"
                hint="Affiliate commission is the markup over the admin base price."
              >
                <Input value="Markup over base price" disabled />
              </Field>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-medium text-[var(--muted)]">
                  Catalog for this affiliate
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Toggle products they may sell. Set sell price on top of your base (leave blank to
                  use base). {enabledProductCount} enabled.
                </p>
              </div>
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

            <SearchInput
              value={productSearch}
              onChange={setProductSearch}
              placeholder="Search products, category, pharmacy..."
              className="w-full mb-3"
            />

            <div className="max-h-[360px] overflow-y-auto rounded-xl border border-[var(--border)] divide-y divide-[var(--border)]">
              {catalogProducts.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--muted)]">
                  {treatments.length === 0
                    ? 'Load treatments / sync Heroship catalog first.'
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
                  const belowBase = sellNum != null && !Number.isNaN(sellNum) && sellNum < base;

                  return (
                    <div
                      key={t.id}
                      className={`px-3 py-3 sm:px-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 ${
                        enabled ? 'bg-[var(--elevated)]/35' : ''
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

          <Field label="Notes" hint={editingId ? `Since ${formatDate(form.contractStart)}` : undefined}>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Contract notes, SLA expectations..."
            />
          </Field>
        </div>
      </Drawer>

      <Modal
        open={Boolean(statusPartner)}
        onClose={() => setStatusPartner(null)}
        title="Update status"
        subtitle={statusPartner ? `${statusPartner.name} · ${statusPartner.code}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStatusPartner(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void saveStatus()} loading={statusSaving}>
              Save status
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Status">
            <Select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as PartnerStatus)}
            >
              {(['Active', 'Pending', 'Paused', 'Churned'] as PartnerStatus[]).map((status) => (
                <option
                  key={status}
                  value={status}
                  disabled={status === 'Active' && statusPartner?.setupFeePaid === false}
                >
                  {status}
                </option>
              ))}
            </Select>
          </Field>
          {statusPartner?.setupFeePaid === false && (
            <p className="text-xs text-[var(--muted)]">
              Active stays unavailable until this affiliate pays the setup fee.
            </p>
          )}
        </div>
      </Modal>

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
