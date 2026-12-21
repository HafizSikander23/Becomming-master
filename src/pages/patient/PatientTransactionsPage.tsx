import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientTransaction } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';

export const PatientTransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<PatientTransaction[]>([]);
  const [summary, setSummary] = useState({ total: 0, succeeded: 0, spent: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await patientPortalApi.fetchPatientTransactions();
        if (!cancelled) {
          setRows(res.data.transactions);
          setSummary(res.data.summary);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load transactions');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const columns: ColumnDef<PatientTransaction>[] = useMemo(
    () => [
      {
        key: 'order',
        header: 'Order',
        sortable: true,
        sortValue: (row) => row.orderNumber,
        render: (row) => <span className="font-mono text-xs">{row.orderNumber}</span>,
      },
      {
        key: 'method',
        header: 'Method',
        render: (row) => <span className="text-sm">{row.method}</span>,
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
        key: 'date',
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
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Transactions</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Payments for your storefront orders.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="text-xs text-[var(--muted)]">Transactions</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{summary.total}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Succeeded</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{summary.succeeded}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Total spent</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">{formatCurrency(summary.spent)}</div>
        </Card>
      </div>

      {error ? (
        <Card>
          <p className="text-sm text-[var(--status-danger)]">{error}</p>
        </Card>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          loading={loading}
          emptyTitle="No transactions"
          emptyDescription="Payments appear here after checkout."
          initialPageSize={12}
          onRowClick={(row) => navigate(`/patient/orders/${row.orderId}`)}
        />
      )}
    </PageTransition>
  );
};
