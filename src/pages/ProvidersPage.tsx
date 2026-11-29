import React, { useEffect, useMemo, useState } from 'react';
import { MoreHorizontal, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { US_STATES } from '../data/mockData';
import type { Provider, ProviderSpecialty, ProviderStatus } from '../types';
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
import { Avatar } from '../components/ui/Avatar';
import { Field, Input, Textarea } from '../components/ui/Field';
import { formatRelativeTime, getInitials } from '../utils/format';

const SPECIALTIES: ProviderSpecialty[] = [
  'Weight Care',
  'Hormone Therapy',
  'Sexual Health',
  'Dermatology',
  'Hair Restoration',
  'Mental Health',
  'Primary Care',
  'Longevity',
];

const STATUSES: ProviderStatus[] = ['Active', 'Pending', 'Inactive', 'Suspended'];

interface ProviderForm {
  firstName: string;
  lastName: string;
  credentials: string;
  email: string;
  phone: string;
  npi: string;
  specialty: ProviderSpecialty;
  status: ProviderStatus;
  licensedStates: string[];
  notes: string;
}

const EMPTY: ProviderForm = {
  firstName: '',
  lastName: '',
  credentials: 'MD',
  email: '',
  phone: '',
  npi: '',
  specialty: 'Weight Care',
  status: 'Pending',
  licensedStates: ['TX', 'FL', 'CA'],
  notes: '',
};

export const ProvidersPage: React.FC = () => {
  const providers = useAppStore((s) => s.providers);
  const providersLoading = useAppStore((s) => s.providersLoading);
  const fetchProviders = useAppStore((s) => s.fetchProviders);
  const addProvider = useAppStore((s) => s.addProvider);
  const updateProvider = useAppStore((s) => s.updateProvider);
  const deleteProvider = useAppStore((s) => s.deleteProvider);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProviderForm>(EMPTY);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [stateDraft, setStateDraft] = useState('TX');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchProviders();
  }, [fetchProviders, authMode]);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return providers.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (specialtyFilter !== 'ALL' && p.specialty !== specialtyFilter) return false;
      if (!q) return true;
      const full = `${p.firstName} ${p.lastName} ${p.credentials}`.toLowerCase();
      return (
        full.includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.npi.includes(q) ||
        p.specialty.toLowerCase().includes(q) ||
        p.licensedStates.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [providers, debounced, statusFilter, specialtyFilter]);

  const stats = useMemo(() => {
    const active = providers.filter((p) => p.status === 'Active');
    const pending = providers.filter((p) => p.status === 'Pending');
    const states = new Set(providers.flatMap((p) => p.licensedStates));
    return {
      total: providers.length,
      active: active.length,
      pending: pending.length,
      coverage: states.size,
      consults: providers.reduce((sum, p) => sum + p.consultsCompleted, 0),
    };
  }, [providers]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setDrawerOpen(true);
  };

  const openEdit = (provider: Provider) => {
    setEditingId(provider.id);
    setForm({
      firstName: provider.firstName,
      lastName: provider.lastName,
      credentials: provider.credentials,
      email: provider.email,
      phone: provider.phone,
      npi: provider.npi,
      specialty: provider.specialty,
      status: provider.status,
      licensedStates: [...provider.licensedStates],
      notes: provider.notes ?? '',
    });
    setDrawerOpen(true);
  };

  const toggleState = (code: string) => {
    setForm((f) => ({
      ...f,
      licensedStates: f.licensedStates.includes(code)
        ? f.licensedStates.filter((s) => s !== code)
        : [...f.licensedStates, code].sort(),
    }));
  };

  const save = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.npi.trim()) {
      return;
    }
    if (form.licensedStates.length === 0) return;
    if (!/^\d{10}$/.test(form.npi.trim())) return;

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      credentials: form.credentials.trim() || 'MD',
      email: form.email.trim(),
      phone: form.phone.trim(),
      npi: form.npi.trim(),
      specialty: form.specialty,
      status: form.status,
      licensedStates: form.licensedStates,
      notes: form.notes.trim() || undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateProvider(editingId, payload);
      } else {
        await addProvider(payload);
      }
      setDrawerOpen(false);
    } catch {
      // toast handled in store
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<Provider>[] = [
    {
      key: 'name',
      header: 'Provider',
      sortable: true,
      sortValue: (r) => `${r.lastName} ${r.firstName}`,
      render: (r) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            name={`${r.firstName} ${r.lastName}`}
            initials={getInitials(`${r.firstName} ${r.lastName}`)}
            size="sm"
          />
          <div className="min-w-0">
            <div className="font-medium text-[var(--text)] truncate">
              {r.firstName} {r.lastName}, {r.credentials}
            </div>
            <div className="text-xs text-[var(--muted)] font-mono">{r.npi}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'specialty',
      header: 'Specialty',
      sortable: true,
      sortValue: (r) => r.specialty,
      render: (r) => <span className="text-sm text-[var(--text)]">{r.specialty}</span>,
    },
    {
      key: 'states',
      header: 'Licensed',
      render: (r) => (
        <span className="text-xs text-[var(--muted)] tabular-nums">
          {r.licensedStates.length} states
          <span className="ml-1.5 font-mono">
            {r.licensedStates.slice(0, 3).join(', ')}
            {r.licensedStates.length > 3 ? '…' : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <Badge variant={getStatusBadgeVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'consults',
      header: 'Consults',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.consultsCompleted,
      render: (r) => (
        <span className="tabular-nums font-medium">{r.consultsCompleted.toLocaleString()}</span>
      ),
    },
    {
      key: 'sla',
      header: 'Avg Review',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.avgReviewHours,
      render: (r) => (
        <span className="tabular-nums text-sm text-[var(--muted)]">
          {r.avgReviewHours > 0 ? `${r.avgReviewHours.toFixed(1)}h` : '—'}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Last Active',
      sortable: true,
      sortValue: (r) => r.lastActiveAt,
      render: (r) => (
        <span className="text-xs text-[var(--muted)]">{formatRelativeTime(r.lastActiveAt)}</span>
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
              aria-label={`Actions for ${r.firstName} ${r.lastName}`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--elevated)] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          }
          items={[
            {
              label: 'Edit Provider',
              onClick: () => openEdit(r),
              disabled: !can('providers', 'edit'),
            },
            { divider: true, label: '', onClick: () => undefined },
            {
              label: 'Remove',
              danger: true,
              icon: <Trash2 className="w-4 h-4" />,
              onClick: () => setDeleteId(r.id),
              disabled: !can('providers', 'delete'),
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
            Providers
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Credentialed physicians and clinicians across treatment verticals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {can('providers', 'create') && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openCreate}>
              Add Provider
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Providers', value: stats.total },
          { label: 'Active', value: stats.active },
          { label: 'Pending Credentialing', value: stats.pending },
          { label: 'State Coverage', value: stats.coverage },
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
          placeholder="Search by name, NPI, specialty, or state..."
          className="flex-1"
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[150px]"
        >
          <option value="ALL">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by specialty"
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[170px]"
        >
          <option value="ALL">All Specialties</option>
          {SPECIALTIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        loading={providersLoading}
        emptyTitle="No providers found"
        emptyDescription="Adjust filters or add a licensed clinician to the network."
        emptyActionLabel={can('providers', 'create') ? 'Add Provider' : undefined}
        onEmptyAction={can('providers', 'create') ? openCreate : undefined}
      />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? 'Edit Provider' : 'Add Provider'}
        subtitle="Credentials, specialty, and licensed states"
        width="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => void save()} loading={saving}>
              {editingId ? 'Save Changes' : 'Create Provider'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Stethoscope className="w-4 h-4" />
            Clinical identity
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="First Name *">
              <Input
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                placeholder="Lena"
              />
            </Field>
            <Field label="Last Name *">
              <Input
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                placeholder="Ortiz"
              />
            </Field>
            <Field label="Credentials">
              <Input
                value={form.credentials}
                onChange={(e) => setForm((f) => ({ ...f, credentials: e.target.value }))}
                placeholder="MD"
              />
            </Field>
            <Field label="NPI *">
              <Input
                value={form.npi}
                onChange={(e) => setForm((f) => ({ ...f, npi: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                placeholder="10-digit NPI"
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
            <Field label="Specialty">
              <Select
                value={form.specialty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, specialty: e.target.value as ProviderSpecialty }))
                }
              >
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProviderStatus }))}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field
            label="Licensed States *"
            hint={`${form.licensedStates.length} selected`}
          >
            <div className="flex gap-2 mb-2">
              <Select
                value={stateDraft}
                onChange={(e) => setStateDraft(e.target.value)}
                className="flex-1"
              >
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (!form.licensedStates.includes(stateDraft)) {
                    toggleState(stateDraft);
                  }
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.licensedStates.length === 0 ? (
                <span className="text-xs text-[var(--muted)]">Add at least one state license.</span>
              ) : (
                form.licensedStates.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleState(code)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    {code} ×
                  </button>
                ))
              )}
            </div>
          </Field>

          <Field label="Notes">
            <Textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Credentialing notes, protocol ownership..."
            />
          </Field>
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Remove provider?"
        description="This removes the clinician from the active directory. Historical consults remain on patient records."
        confirmLabel="Remove"
        onConfirm={() => {
          if (!deleteId) return;
          void deleteProvider(deleteId).finally(() => setDeleteId(null));
        }}
      />
    </PageTransition>
  );
};
