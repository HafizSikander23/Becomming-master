import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Package, ShoppingBag, Wallet } from 'lucide-react';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientDashboardData } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { Skeleton, StatCardSkeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';

export const PatientDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<PatientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await patientPortalApi.fetchPatientDashboard();
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load dashboard');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 max-w-6xl">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load dashboard</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  const { profile, stats, recentOrders, recentTransactions } = data;

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div>
        <p className="text-sm text-[var(--muted)]">Welcome back</p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{profile.fullName}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Your treatments, orders, and payments in one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Orders"
          value={stats.orders}
          trendPercent={0}
          sparklineData={[]}
          icon={<ShoppingBag className="w-4 h-4" />}
          onClick={() => navigate('/patient/orders')}
        />
        <StatCard
          label="Open orders"
          value={stats.openOrders}
          trendPercent={0}
          sparklineData={[]}
          icon={<Package className="w-4 h-4" />}
          onClick={() => navigate('/patient/orders')}
        />
        <StatCard
          label="Products"
          value={stats.products}
          trendPercent={0}
          sparklineData={[]}
          icon={<Wallet className="w-4 h-4" />}
          onClick={() => navigate('/patient/products')}
        />
        <StatCard
          label="Total spent"
          value={stats.totalSpent}
          prefix="$"
          decimals={0}
          trendPercent={0}
          sparklineData={[]}
          icon={<CreditCard className="w-4 h-4" />}
          highlightGold
          onClick={() => navigate('/patient/transactions')}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            <button
              type="button"
              className="text-sm text-[#B8741A] hover:underline"
              onClick={() => navigate('/patient/orders')}
            >
              View all
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No orders yet.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => navigate(`/patient/orders/${order.id}`)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3 text-left hover:bg-[var(--elevated)]"
                >
                  <div>
                    <div className="text-sm font-medium">{order.productName}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {order.orderNumber} · {formatDate(order.createdAt)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium tabular-nums">{formatCurrency(order.amount)}</div>
                    <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent transactions</h2>
            <button
              type="button"
              className="text-sm text-[#B8741A] hover:underline"
              onClick={() => navigate('/patient/transactions')}
            >
              View all
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No payments yet.</p>
          ) : (
            <div className="space-y-3">
              {recentTransactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium">{txn.orderNumber}</div>
                    <div className="text-xs text-[var(--muted)]">{formatDate(txn.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium tabular-nums">{formatCurrency(txn.amount)}</div>
                    <Badge variant={getStatusBadgeVariant(txn.status)}>{txn.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </PageTransition>
  );
};
