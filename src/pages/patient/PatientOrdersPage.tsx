import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientOrder } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';

const STATUSES = ['ALL', 'Pending', 'Under Review', 'Cancelled', 'Refunded'];

export const PatientOrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<PatientOrder[]>([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, paid: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await patientPortalApi.fetchPatientOrders({
          status,
          q: debouncedSearch || undefined,
        });
        if (!cancelled) {
          setOrders(res.data.orders);
          setSummary(res.data.summary);
        }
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
  }, [status, debouncedSearch]);

  const columns: ColumnDef<PatientOrder>[] = useMemo(
    () => [
      {
        key: 'order',
        header: 'Order',
        sortable: true,
        sortValue: (row) => row.orderNumber,
        render: (row) => <span className="font-mono text-xs">{row.orderNumber}</span>,
      },
      {
        key: 'product',
        header: 'Product',
        sortable: true,
        sortValue: (row) => row.productName,
        render: (row) => (
          <div>
            <div className="text-sm font-medium">{row.productName}</div>
            <div className="text-[11px] text-[var(--muted)]">{row.pharmacyName}</div>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        sortValue: (row) => row.status,
        render: (row) => <Badge variant={getStatusBadgeVariant(row.status)}>{row.status}</Badge>,
      },
      {
        key: 'amount',
        header: 'Amount',
        align: 'right',
        sortable: true,
        sortValue: (row) => row.amount,
        render: (row) => <span className="tabular-nums text-sm font-medium">{formatCurrency(row.amount)}</span>,
      },
      {
        key: 'created',
        header: 'Date',
        sortable: true,
        sortValue: (row) => row.createdAt,
        render: (row) => <span className="text-xs text-[var(--muted)]">{formatDate(row.createdAt)}</span>,
      },
    ],
    []
  );

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Orders</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Track intake, review, and fulfillment.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="text-xs text-[var(--muted)]">Total orders</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{summary.total}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Open</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{summary.open}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Paid</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{summary.paid}</div>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search order or product..."
          className="w-full sm:flex-1"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={STATUSES.map((value) => ({ value, label: value === 'ALL' ? 'All statuses' : value }))}
          className="sm:w-52"
        />
      </div>

      {error ? (
        <Card>
          <p className="text-sm text-[var(--status-danger)]">{error}</p>
        </Card>
      ) : (
        <DataTable
          data={orders}
          columns={columns}
          loading={loading}
          emptyTitle="No orders"
          emptyDescription="Orders placed with your email will appear here."
          initialPageSize={12}
          onRowClick={(row) => navigate(`/patient/orders/${row.id}`)}
        />
      )}
    </PageTransition>
  );
};
