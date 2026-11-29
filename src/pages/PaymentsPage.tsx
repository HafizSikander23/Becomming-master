import React, { useMemo, useState } from 'react';
import { CreditCard, MoreHorizontal, RefreshCcw } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import type { PaymentStatus, PaymentTransaction } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Dropdown } from '../components/ui/Dropdown';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDateTime } from '../utils/format';

export const PaymentsPage: React.FC = () => {
  const { loading } = useSimulatedLoading(450);
  const payments = useAppStore((s) => s.payments);
  const updatePaymentStatus = useAppStore((s) => s.updatePaymentStatus);
  const can = useAppStore((s) => s.can);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [refundId, setRefundId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (methodFilter !== 'ALL' && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.patientName.toLowerCase().includes(q) ||
        (p.orderId ?? '').toLowerCase().includes(q) ||
        (p.partnerName ?? '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [payments, debounced, statusFilter, methodFilter]);

  const summary = useMemo(() => {
    const succeeded = payments.filter((p) => p.status === 'Succeeded');
    const pending = payments.filter((p) => p.status === 'Pending');
    const failed = payments.filter((p) => p.status === 'Failed' || p.status === 'Disputed');
    return {
      volume: succeeded.reduce((s, p) => s + p.amount, 0),
      net: succeeded.reduce((s, p) => s + p.net, 0),
      pending: pending.reduce((s, p) => s + p.amount, 0),
      issues: failed.length,
    };
  }, [payments]);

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
      key: 'order',
      header: 'Order',
      render: (r) => (
        <span className="font-mono text-xs text-[var(--muted)]">{r.orderId ?? '—'}</span>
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
              label: 'Mark Succeeded',
              onClick: () => updatePaymentStatus(r.id, 'Succeeded'),
              disabled: !can('payments', 'edit') || r.status === 'Succeeded',
            },
            {
              label: 'Mark Pending',
              onClick: () => updatePaymentStatus(r.id, 'Pending'),
              disabled: !can('payments', 'edit'),
            },
            { divider: true, label: '', onClick: () => undefined },
            {
              label: 'Issue Refund',
              danger: true,
              icon: <RefreshCcw className="w-4 h-4" />,
              onClick: () => setRefundId(r.id),
              disabled: !can('payments', 'edit') || r.status === 'Refunded',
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
            Patient charges, partner remittances, refunds, and disputes.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--muted)] shrink-0">
          <CreditCard className="w-4 h-4" />
          Settlement currency USD
        </div>
      </div>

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

      <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by transaction, patient, order, or partner..."
          className="flex-1"
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[160px]"
        >
          <option value="ALL">All Statuses</option>
          {(['Succeeded', 'Pending', 'Failed', 'Refunded', 'Disputed'] as PaymentStatus[]).map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </Select>
        <Select
          aria-label="Filter by method"
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[140px]"
        >
          <option value="ALL">All Methods</option>
          {['Card', 'ACH', 'Wire', 'Invoice'].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        loading={loading}
        emptyTitle="No payments found"
        emptyDescription="Try a different search or clear status filters."
      />

      <ConfirmDialog
        open={Boolean(refundId)}
        onClose={() => setRefundId(null)}
        title="Issue refund?"
        description="This marks the transaction as refunded and zeros net settlement for reporting."
        confirmLabel="Refund"
        onConfirm={() => {
          if (refundId) updatePaymentStatus(refundId, 'Refunded');
          setRefundId(null);
        }}
      />
    </PageTransition>
  );
};
