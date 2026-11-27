import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Plus } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import { US_STATES } from '../data/mockData';
import type { Order, OrderStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterChips, type ActiveFilterChip } from '../components/ui/FilterChips';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../utils/format';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Sent to Pharmacy',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Refunded',
];

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading } = useSimulatedLoading(500);

  const orders = useAppStore((s) => s.orders);
  const patients = useAppStore((s) => s.patients);
  const treatments = useAppStore((s) => s.treatments);
  const pharmacies = useAppStore((s) => s.pharmacies);
  const addOrder = useAppStore((s) => s.addOrder);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const can = useAppStore((s) => s.can);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pharmacyFilter, setPharmacyFilter] = useState<string>('ALL');
  const [treatmentFilter, setTreatmentFilter] = useState<string>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('ALL');

  // Create Order Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    patientId: patients[0]?.id ?? '',
    treatmentId: treatments[0]?.id ?? '',
    pharmacyId: pharmacies[0]?.id ?? '',
    billingCycle: 'Monthly' as 'Monthly' | 'Quarterly',
  });

  useEffect(() => {
    const st = searchParams.get('status');
    if (st && ORDER_STATUSES.includes(st as OrderStatus)) {
      setStatusFilter(st);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const filteredOrders = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (q) {
        const hay = `${o.id} ${o.patientName} ${o.treatmentName} ${o.pharmacyName} ${o.patientState}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (pharmacyFilter !== 'ALL' && o.pharmacyId !== pharmacyFilter) return false;
      if (treatmentFilter !== 'ALL' && o.treatmentId !== treatmentFilter) return false;
      if (stateFilter !== 'ALL' && o.patientState !== stateFilter) return false;
      return true;
    });
  }, [orders, debouncedSearch, statusFilter, pharmacyFilter, treatmentFilter, stateFilter]);

  const filterChips: ActiveFilterChip[] = useMemo(() => {
    const list: ActiveFilterChip[] = [];
    if (statusFilter !== 'ALL') {
      list.push({ key: 'status', label: 'Status', value: statusFilter, onRemove: () => setStatusFilter('ALL') });
    }
    if (pharmacyFilter !== 'ALL') {
      const ph = pharmacies.find((p) => p.id === pharmacyFilter);
      list.push({ key: 'pharmacy', label: 'Pharmacy', value: ph?.name ?? pharmacyFilter, onRemove: () => setPharmacyFilter('ALL') });
    }
    if (treatmentFilter !== 'ALL') {
      const tr = treatments.find((t) => t.id === treatmentFilter);
      list.push({ key: 'treatment', label: 'Treatment', value: tr?.name ?? treatmentFilter, onRemove: () => setTreatmentFilter('ALL') });
    }
    if (stateFilter !== 'ALL') {
      list.push({ key: 'state', label: 'State', value: stateFilter, onRemove: () => setStateFilter('ALL') });
    }
    return list;
  }, [statusFilter, pharmacyFilter, treatmentFilter, stateFilter, pharmacies, treatments]);

  const clearAll = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPharmacyFilter('ALL');
    setTreatmentFilter('ALL');
    setStateFilter('ALL');
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const pt = patients.find((p) => p.id === newOrderForm.patientId);
    const tr = treatments.find((t) => t.id === newOrderForm.treatmentId);
    const ph = pharmacies.find((p) => p.id === newOrderForm.pharmacyId);
    if (!pt || !tr || !ph) return;

    const amount =
      newOrderForm.billingCycle === 'Quarterly' ? tr.quarterlyPrice : tr.monthlyPrice;

    const created = addOrder({
      patientId: pt.id,
      patientName: `${pt.firstName} ${pt.lastName}`,
      patientState: pt.state,
      treatmentId: tr.id,
      treatmentName: tr.name,
      variantLabel: tr.variants[0]?.label ?? 'Standard',
      pharmacyId: ph.id,
      pharmacyName: ph.name,
      amount,
      consultationFee: tr.consultationCost,
      shippingFee: 0,
      billingCycle: newOrderForm.billingCycle,
      status: 'Pending',
    });
    setCreateOpen(false);
    navigate(`/orders/${created.id}`);
  };

  const columns: ColumnDef<Order>[] = [
    {
      key: 'id',
      header: 'Order ID',
      sortable: true,
      sortValue: (o) => o.id,
      render: (o) => (
        <span className="font-mono text-xs font-semibold text-[#F5A623] whitespace-nowrap">
          {o.id}
        </span>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      sortable: true,
      sortValue: (o) => o.patientName,
      render: (o) => (
        <div>
          <div className="font-medium text-[var(--text)] whitespace-nowrap">{o.patientName}</div>
          <div className="text-xs text-[var(--muted)]">{o.patientState}</div>
        </div>
      ),
    },
    {
      key: 'treatment',
      header: 'Treatment',
      sortable: true,
      sortValue: (o) => o.treatmentName,
      render: (o) => (
        <div className="max-w-[210px]">
          <div className="text-xs font-medium text-[var(--text)] truncate">{o.treatmentName}</div>
          <div className="text-[11px] text-[var(--muted)] truncate">{o.variantLabel}</div>
        </div>
      ),
    },
    {
      key: 'pharmacy',
      header: 'Pharmacy',
      sortable: true,
      sortValue: (o) => o.pharmacyName,
      render: (o) => (
        <span className="text-xs text-[var(--muted)] block max-w-[180px] truncate">
          {o.pharmacyName}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (o) => o.amount,
      render: (o) => (
        <div>
          <div className="font-semibold tabular-nums">{formatCurrency(o.amount)}</div>
          <div className="text-[11px] text-[var(--muted)]">{o.billingCycle}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Pipeline Status',
      sortable: true,
      sortValue: (o) => o.status,
      render: (o) => (
        <div onClick={(e) => e.stopPropagation()}>
          {can('orders', 'edit') ? (
            <select
              aria-label={`Change status for ${o.id}`}
              value={o.status}
              onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
              className="h-8 px-2.5 rounded-[8px] bg-[var(--elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:border-[#F5A623] focus:outline-none cursor-pointer"
            >
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : (
            <Badge variant={getStatusBadgeVariant(o.status)}>{o.status}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      align: 'right',
      sortable: true,
      sortValue: (o) => o.createdAt,
      render: (o) => (
        <span className="text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
          {formatDate(o.createdAt)}
        </span>
      ),
    },
    {
      key: 'view',
      header: '',
      align: 'right',
      render: (o) => (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Eye className="w-3.5 h-3.5" />}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/orders/${o.id}`);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)]">
            Order Management
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track clinical approvals, pharmacy dispatch routing, cold-chain shipments, and patient deliveries.
          </p>
        </div>

        {can('orders', 'create') && (
          <Button
            variant="primary"
            size="md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create Order
          </Button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search order ID, patient, treatment, or pharmacy..."
          className="w-full sm:w-72"
        />
        <select
          aria-label="Filter by order status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by pharmacy"
          value={pharmacyFilter}
          onChange={(e) => setPharmacyFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All Pharmacies</option>
          {pharmacies.map((ph) => (
            <option key={ph.id} value={ph.id}>
              {ph.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by treatment"
          value={treatmentFilter}
          onChange={(e) => setTreatmentFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All Treatments</option>
          {treatments.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by state"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All States</option>
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code}
            </option>
          ))}
        </select>
      </div>

      <FilterChips chips={filterChips} onClearAll={clearAll} />

      <DataTable
        data={filteredOrders}
        columns={columns}
        loading={loading}
        onRowClick={(o) => navigate(`/orders/${o.id}`)}
        emptyTitle="No matching orders"
        emptyDescription="Try adjusting your status, pharmacy, or search filters."
        emptyActionLabel="Reset Filters"
        onEmptyAction={clearAll}
      />

      {/* Create Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Prescription Order"
        subtitle="Manually generate and route a clinical refill or new patient order"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Patient</label>
            <select
              value={newOrderForm.patientId}
              onChange={(e) => setNewOrderForm({ ...newOrderForm, patientId: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} ({p.state})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Treatment</label>
            <select
              value={newOrderForm.treatmentId}
              onChange={(e) => setNewOrderForm({ ...newOrderForm, treatmentId: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              {treatments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (${t.monthlyPrice}/mo · ${t.quarterlyPrice}/qtr)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Fulfillment Pharmacy</label>
              <select
                value={newOrderForm.pharmacyId}
                onChange={(e) => setNewOrderForm({ ...newOrderForm, pharmacyId: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                {pharmacies.map((ph) => (
                  <option key={ph.id} value={ph.id}>
                    {ph.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Billing Cycle</label>
              <select
                value={newOrderForm.billingCycle}
                onChange={(e) =>
                  setNewOrderForm({
                    ...newOrderForm,
                    billingCycle: e.target.value as 'Monthly' | 'Quarterly',
                  })
                }
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border)]">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create & Route Order
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
