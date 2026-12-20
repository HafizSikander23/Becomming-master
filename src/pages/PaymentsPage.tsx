import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, MoreHorizontal } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import type { PaymentKind, PaymentStatus, PaymentTransaction } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterChips, type ActiveFilterChip } from '../components/ui/FilterChips';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Dropdown } from '../components/ui/Dropdown';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { formatCurrency, formatDateTime } from '../utils/format';
import { fetchAdminPayments } from '../api/payments';
import { ApiClientError } from '../api/client';

const STATUSES: PaymentStatus[] = ['Succeeded', 'Pending', 'Failed', 'Refunded', 'Disputed'];

export const PaymentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [kindFilter, setKindFilter] = useState('ALL');
  const [partnerFilter, setPartnerFilter] = useState('ALL');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAdminPayments();
        if (!cancelled) setPayments(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load payments');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const partners = useMemo(() => {
    const map = new Map<string, string>();
    for (const payment of payments) {
      if (payment.partnerId && payment.partnerName) map.set(payment.partnerId, payment.partnerName);
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [payments]);

  const methods = useMemo(
    () => Array.from(new Set(payments.map((p) => p.method).filter(Boolean))).sort(),
    [payments]
  );

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (methodFilter !== 'ALL' && p.method !== methodFilter) return false;
      if (kindFilter !== 'ALL' && p.kind !== kindFilter) return false;
      if (partnerFilter !== 'ALL' && p.partnerId !== partnerFilter) return false;
      if (!q) return true;
      return [
        p.id,
        p.patientName,
        p.orderId,
        p.partnerName,
        p.description,
        p.paypalOrderId,
        p.paypalCaptureId,
        p.kind,
        p.status,
        p.method,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [payments, debounced, statusFilter, methodFilter, kindFilter, partnerFilter]);

  const summary = useMemo(() => {
    const succeeded = filtered.filter((p) => p.status === 'Succeeded');
    const pending = filtered.filter((p) => p.status === 'Pending');
    const failed = filtered.filter((p) => p.status === 'Failed' || p.status === 'Disputed');
    return {
      volume: succeeded.reduce((s, p) => s + p.amount, 0),
      net: succeeded.reduce((s, p) => s + p.net, 0),
      pending: pending.reduce((s, p) => s + p.amount, 0),
      issues: failed.length,
    };
  }, [filtered]);

  const filterChips: ActiveFilterChip[] = useMemo(() => {
    const list: ActiveFilterChip[] = [];
    if (kindFilter !== 'ALL') {
      list.push({
        key: 'kind',
        label: 'Type',
        value: kindFilter === 'platform' ? 'Platform' : 'Monthly',
        onRemove: () => setKindFilter('ALL'),
      });
    }
    if (statusFilter !== 'ALL') {
      list.push({
        key: 'status',
        label: 'Status',
        value: statusFilter,
        onRemove: () => setStatusFilter('ALL'),
      });
    }
    if (methodFilter !== 'ALL') {
      list.push({
        key: 'method',
        label: 'Method',
        value: methodFilter,
        onRemove: () => setMethodFilter('ALL'),
      });
    }
    if (partnerFilter !== 'ALL') {
      const partner = partners.find((p) => p.id === partnerFilter);
      list.push({
        key: 'partner',
        label: 'Affiliate',
        value: partner?.name ?? partnerFilter,
        onRemove: () => setPartnerFilter('ALL'),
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
  }, [kindFilter, statusFilter, methodFilter, partnerFilter, partners, debounced]);

  const clearAll = () => {
    setSearch('');
    setStatusFilter('ALL');
    setMethodFilter('ALL');
    setKindFilter('ALL');
    setPartnerFilter('ALL');
  };

  const columns: ColumnDef<PaymentTransaction>[] = [
    {
      key: 'id',
      header: 'Transaction',
      sortable: true,
      sortValue: (r) => r.id,
      render: (r) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[var(--accent)]">{r.id}</div>
          <div className="text-xs text-[var(--muted)] mt-0.5 line-clamp-1">{r.description}</div>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'Type',
      sortable: true,
      sortValue: (r) => r.kind || '',
      render: (r) => (
        <Badge variant={r.kind === 'monthly' ? 'gold' : 'neutral'}>
          {r.kind === 'monthly' ? 'Monthly' : 'Platform'}
        </Badge>
      ),
    },
    {
      key: 'patient',
      header: 'Payer',
      sortable: true,
      sortValue: (r) => r.patientName,
      render: (r) => (
        <div>
          <div className="text-sm text-[var(--text)]">{r.patientName}</div>
          {r.partnerName && <div className="text-xs text-[var(--muted)]">{r.partnerName}</div>}
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (r) => <Badge variant="neutral">{r.method}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => <Badge variant={getStatusBadgeVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.amount,
      render: (r) => <span className="tabular-nums font-medium">{formatCurrency(r.amount, 2)}</span>,
    },
    {
      key: 'net',
      header: 'Net',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.net,
      render: (r) => (
        <span className="tabular-nums text-[var(--muted)]">{formatCurrency(r.net, 2)}</span>
      ),
    },
    {
      key: 'created',
      header: 'Created',
      sortable: true,
      sortValue: (r) => r.createdAt,
      render: (r) => (
        <span className="text-xs text-[var(--muted)] whitespace-nowrap">
          {formatDateTime(r.createdAt)}
        </span>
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
              aria-label={`Actions for ${r.id}`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--elevated)] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          }
          items={[
            {
              label: 'View affiliate',
              onClick: () => navigate('/partners'),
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
            Payments
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Platform setup fees and monthly affiliate fees. Product orders live on the orders page.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--muted)] shrink-0">
          <CreditCard className="w-4 h-4" />
          Settlement currency USD
        </div>
      </div>

      {error && (
        <Card className="!p-4">
          <p className="text-sm text-[var(--status-danger)]">{error}</p>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Captured Volume</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
            {formatCurrency(summary.volume)}
          </div>
        </Card>
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Net Settled</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
            {formatCurrency(summary.net)}
          </div>
        </Card>
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Pending</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
            {formatCurrency(summary.pending)}
          </div>
        </Card>
        <Card padding="sm" className="!p-4">
          <div className="text-xs text-[var(--muted)]">Failed / Disputed</div>
          <div className="mt-1 text-xl font-semibold tracking-tight tabular-nums text-[var(--status-danger)]">
            {summary.issues}
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col xl:flex-row gap-2 xl:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by transaction, affiliate, fee type, or PayPal id..."
            className="flex-1"
          />
          <Select
            aria-label="Filter by type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as PaymentKind | 'ALL')}
            className="w-full sm:w-auto sm:min-w-[150px]"
          >
            <option value="ALL">All types</option>
            <option value="platform">Platform</option>
            <option value="monthly">Monthly</option>
          </Select>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[150px]"
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[140px]"
          >
            <option value="ALL">All methods</option>
            {(methods.length ? methods : ['PayPal']).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by affiliate"
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[180px]"
          >
            <option value="ALL">All affiliates</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        <FilterChips chips={filterChips} onClearAll={clearAll} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        loading={loading}
        emptyTitle="No payments found"
        emptyDescription="Try a different search or clear the type, status, method, and affiliate filters. Product orders are on the orders page."
      />
    </PageTransition>
  );
};
