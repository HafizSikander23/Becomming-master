import React, { useEffect, useMemo, useState } from 'react';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { AffiliateOrderRow, AffiliateOrdersData } from '../../api/affiliatePortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';
import { useDebounce } from '../../hooks/useDebounce';

const STATUSES = [
  'ALL',
  'Pending',
  'Under Review',
  'Approved',
  'Sent to Pharmacy',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const AffiliateOrdersPage: React.FC = () => {
  const [data, setData] = useState<AffiliateOrdersData | null>(null);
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
        const res = await affiliatePortalApi.fetchAffiliateOrders({
          status,
          q: debouncedSearch || undefined,
        });
        if (!cancelled) setData(res.data);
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

  const columns: ColumnDef<AffiliateOrderRow>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Order',
        sortable: true,
        sortValue: (r) => r.id,
        render: (r) => <span className="font-mono text-xs">{r.id}</span>,
      },
      {
        key: 'patient',
        header: 'Patient',
        sortable: true,
        sortValue: (r) => r.patientName,
        render: (r) => (
          <div>
            <div className="text-sm font-medium">{r.patientName}</div>
            <div className="text-[11px] text-[var(--muted)]">{r.patientState}</div>
          </div>
        ),
      },
      {
        key: 'product',
        header: 'Product',
        sortable: true,
        sortValue: (r) => r.productName,
        render: (r) => (
          <div className="max-w-[220px]">
            <div className="text-sm truncate">{r.productName}</div>
            <div className="text-[11px] text-[var(--muted)] truncate">
              {r.category} · {r.pharmacyName}
            </div>
          </div>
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
        key: 'amount',
        header: 'Amount',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.amount,
        render: (r) => (
          <span className="tabular-nums text-sm font-medium">{formatCurrency(r.amount)}</span>
        ),
      },
      {
        key: 'commission',
        header: 'Commission',
        align: 'right',
        sortable: true,
        sortValue: (r) => r.commission,
        render: (r) => (
          <span className="tabular-nums text-sm text-[#F5A623]">{formatCurrency(r.commission)}</span>
        ),
      },
      {
        key: 'created',
        header: 'Created',
        sortable: true,
        sortValue: (r) => r.createdAt,
        render: (r) => <span className="text-xs text-[var(--muted)]">{formatDate(r.createdAt)}</span>,
      },
    ],
    []
  );

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Orders</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Referred patients moving through intake, physician review, and Heroship fulfillment.
          </p>
        </div>
        {data?.preview && <Badge variant="info">Preview attribution</Badge>}
      </div>

      {data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="text-xs text-[var(--muted)]">Total orders</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{data.summary.total}</div>
          </Card>
          <Card>
            <div className="text-xs text-[var(--muted)]">In progress</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{data.summary.open}</div>
          </Card>
          <Card>
            <div className="text-xs text-[var(--muted)]">Delivered</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums">{data.summary.delivered}</div>
          </Card>
          <Card>
            <div className="text-xs text-[var(--muted)]">Commission (period)</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums text-[#F5A623]">
              {formatCurrency(data.summary.commission)}
            </div>
          </Card>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search order, patient, product..."
          className="w-full sm:flex-1"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={STATUSES.map((s) => ({ value: s, label: s === 'ALL' ? 'All statuses' : s }))}
          className="sm:w-52"
        />
      </div>

      {error ? (
        <Card>
          <p className="text-sm text-[var(--status-danger)]">{error}</p>
        </Card>
      ) : (
        <DataTable
          data={data?.orders || []}
          columns={columns}
          loading={loading}
          emptyTitle="No referred orders"
          emptyDescription="Orders attributed to your storefront will appear here."
          initialPageSize={12}
        />
      )}

      {data?.note && (
        <p className="text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl px-4 py-3">
          {data.note}
        </p>
      )}
    </PageTransition>
  );
};
