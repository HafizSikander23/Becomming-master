import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import type { Order, OrderStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterChips, type ActiveFilterChip } from '../components/ui/FilterChips';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { formatCurrency, formatDate } from '../utils/format';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { fetchAdminOrders } from '../api/orders';
import { ApiClientError } from '../api/client';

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

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pharmacyFilter, setPharmacyFilter] = useState<string>('ALL');
  const [treatmentFilter, setTreatmentFilter] = useState<string>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [affiliateFilter, setAffiliateFilter] = useState<string>('ALL');

  useEffect(() => {
    const st = searchParams.get('status');
    if (st && ORDER_STATUSES.includes(st as OrderStatus)) {
      setStatusFilter(st);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAdminOrders();
        if (!cancelled) setOrders(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load orders');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pharmacies = useMemo(() => {
    const map = new Map<string, string>();
    for (const order of orders) map.set(order.pharmacyId, order.pharmacyName);
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [orders]);

  const treatments = useMemo(() => {
    const map = new Map<string, string>();
    for (const order of orders) {
      if (order.treatmentId) map.set(order.treatmentId, order.treatmentName);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [orders]);

  const states = useMemo(
    () => Array.from(new Set(orders.map((o) => o.patientState).filter(Boolean))).sort(),
    [orders]
  );

  const affiliates = useMemo(() => {
    const map = new Map<string, string>();
    for (const order of orders) {
      if (order.affiliateId) map.set(order.affiliateId, order.affiliateName || order.affiliateId);
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (q) {
        const hay = `${o.id} ${o.orderNumber || ''} ${o.patientName} ${o.treatmentName} ${o.pharmacyName} ${o.patientState} ${o.affiliateName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (pharmacyFilter !== 'ALL' && o.pharmacyId !== pharmacyFilter) return false;
      if (treatmentFilter !== 'ALL' && o.treatmentId !== treatmentFilter) return false;
      if (stateFilter !== 'ALL' && o.patientState !== stateFilter) return false;
      if (affiliateFilter !== 'ALL' && o.affiliateId !== affiliateFilter) return false;
      return true;
    });
  }, [orders, debouncedSearch, statusFilter, pharmacyFilter, treatmentFilter, stateFilter, affiliateFilter]);

  const summary = useMemo(() => {
    const paid = filteredOrders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded' && o.status !== 'Pending');
    return {
      orders: filteredOrders.length,
      sales: paid.reduce((sum, o) => sum + o.amount, 0),
      commission: paid.reduce((sum, o) => sum + Number(o.commission || 0), 0),
    };
  }, [filteredOrders]);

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
    if (affiliateFilter !== 'ALL') {
      const affiliate = affiliates.find((a) => a.id === affiliateFilter);
      list.push({
        key: 'affiliate',
        label: 'Affiliate',
        value: affiliate?.name ?? affiliateFilter,
        onRemove: () => setAffiliateFilter('ALL'),
      });
    }
    return list;
  }, [statusFilter, pharmacyFilter, treatmentFilter, stateFilter, affiliateFilter, pharmacies, treatments, affiliates]);

  const clearAll = () => {
    setSearch('');
    setStatusFilter('ALL');
    setPharmacyFilter('ALL');
    setTreatmentFilter('ALL');
    setStateFilter('ALL');
    setAffiliateFilter('ALL');
  };

  const columns: ColumnDef<Order>[] = [
    {
      key: 'id',
      header: 'Order ID',
      sortable: true,
      sortValue: (o) => o.orderNumber || o.id,
      render: (o) => (
        <span className="font-mono text-xs font-semibold text-[#F5A623] whitespace-nowrap">
          {o.orderNumber || o.id}
        </span>
      ),
    },
    {
      key: 'affiliate',
      header: 'Affiliate',
      sortable: true,
      sortValue: (o) => o.affiliateName || '',
      render: (o) => (
        <div>
          <div className="text-sm font-medium text-[var(--text)] whitespace-nowrap">
            {o.affiliateName || '—'}
          </div>
          <div className="text-xs text-[var(--muted)]">Markup commission</div>
        </div>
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
      key: 'commission',
      header: 'Affiliate commission',
      align: 'right',
      sortable: true,
      sortValue: (o) => Number(o.commission || 0),
      render: (o) => (
        <div>
          <div className="font-semibold tabular-nums text-[#F5A623]">
            {formatCurrency(Number(o.commission || 0))}
          </div>
          <div className="text-[11px] text-[var(--muted)]">
            Base {formatCurrency(Number(o.baseAmount || 0))}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Pipeline Status',
      sortable: true,
      sortValue: (o) => o.status,
      render: (o) => <Badge variant={getStatusBadgeVariant(o.status)}>{o.status}</Badge>,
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
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Product orders
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Storefront product orders, the affiliate that received them, and the markup commission due.
          </p>
        </div>
      </div>

      {error && (
        <p className="text-sm text-[var(--danger,#D64545)]">{error}</p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Orders</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{summary.orders}</div>
        </Card>
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Paid product sales</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
            {formatCurrency(summary.sales)}
          </div>
        </Card>
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Affiliate commission</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums text-[#F5A623]">
            {formatCurrency(summary.commission)}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search order, patient, product, affiliate, or pharmacy..."
          className="w-full sm:w-72"
        />
        <Select
          aria-label="Filter by order status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          size="md"
          className="w-full sm:w-auto sm:min-w-[160px]"
        >
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by pharmacy"
          value={pharmacyFilter}
          onChange={(e) => setPharmacyFilter(e.target.value)}
          size="md"
          className="w-full sm:w-auto sm:min-w-[160px]"
        >
          <option value="ALL">All Pharmacies</option>
          {pharmacies.map((ph) => (
            <option key={ph.id} value={ph.id}>
              {ph.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by treatment"
          value={treatmentFilter}
          onChange={(e) => setTreatmentFilter(e.target.value)}
          size="md"
          className="w-full sm:w-auto sm:min-w-[160px]"
        >
          <option value="ALL">All Treatments</option>
          {treatments.map((tr) => (
            <option key={tr.id} value={tr.id}>
              {tr.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by state"
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          size="md"
          className="w-full sm:w-auto sm:min-w-[160px]"
        >
          <option value="ALL">All States</option>
          {states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by affiliate"
          value={affiliateFilter}
          onChange={(e) => setAffiliateFilter(e.target.value)}
          size="md"
          className="w-full sm:w-auto sm:min-w-[180px]"
        >
          <option value="ALL">All affiliates</option>
          {affiliates.map((affiliate) => (
            <option key={affiliate.id} value={affiliate.id}>
              {affiliate.name}
            </option>
          ))}
        </Select>
      </div>

      <FilterChips chips={filterChips} onClearAll={clearAll} />

      <DataTable
        data={filteredOrders}
        columns={columns}
        loading={loading}
        onRowClick={(o) => navigate(`/orders/${o.id}`)}
        emptyTitle="No matching orders"
        emptyDescription="Paid storefront checkouts will appear here after PayPal capture."
        emptyActionLabel="Reset Filters"
        onEmptyAction={clearAll}
      />
    </PageTransition>
  );
};
