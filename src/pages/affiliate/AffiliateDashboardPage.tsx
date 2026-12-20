import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  DollarSign,
  Package,
  Percent,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { AffiliateDashboardData } from '../../api/affiliatePortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { Skeleton, StatCardSkeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';
import {
  getPatientStorefrontUrl,
  getStorefrontProductionHost,
} from '../../utils/storefrontUrl';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#F5A623',
  'Under Review': '#E8B86D',
  Approved: '#4B7A68',
  'Sent to Pharmacy': '#6B9B88',
  Shipped: '#8FB5A5',
  Delivered: '#1A3D32',
  Cancelled: '#D64545',
};

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: '12px',
  color: 'var(--text)',
  fontSize: '12px',
};

export const AffiliateDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<AffiliateDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metric, setMetric] = useState<'revenue' | 'orders' | 'commission'>('revenue');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await affiliatePortalApi.fetchAffiliateDashboard();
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

  const metricLabel = useMemo(
    () =>
      ({
        revenue: 'Revenue',
        orders: 'Orders',
        commission: 'Commission',
      })[metric],
    [metric]
  );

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
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load affiliate dashboard</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  const { affiliate, stats, charts, recentOrders } = data;
  const host = getStorefrontProductionHost(
    affiliate.storefront?.subdomain,
    affiliate.storefront?.customDomain
  );
  const previewUrl = getPatientStorefrontUrl(
    affiliate.storefront?.subdomain,
    affiliate.storefront?.customDomain,
    !stats.storefrontPublished
  );

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">Welcome back</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            {affiliate.storefront?.brandName || affiliate.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Performance across storefront referrals, catalog pricing, and commissions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={affiliate.status === 'Active' ? 'success' : 'warning'}>
            {affiliate.status}
          </Badge>
          {stats.storefrontPublished ? (
            <Badge variant="gold">Storefront live</Badge>
          ) : (
            <Badge variant="neutral">Storefront draft</Badge>
          )}
          {data.preview && <Badge variant="info">Preview metrics</Badge>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="30d revenue"
          value={stats.monthlyRevenue}
          prefix="$"
          decimals={0}
          trendPercent={stats.revenueTrend}
          sparklineData={stats.revenueSpark}
          icon={<DollarSign className="w-4 h-4" />}
          highlightGold
          onClick={() => navigate('/affiliate/revenue')}
        />
        <StatCard
          label="Orders"
          value={stats.ordersCount}
          trendPercent={stats.ordersTrend}
          sparklineData={stats.ordersSpark}
          icon={<ShoppingBag className="w-4 h-4" />}
          onClick={() => navigate('/affiliate/orders')}
        />
        <StatCard
          label="Commission"
          value={stats.commissionEarned}
          prefix="$"
          decimals={0}
          trendPercent={stats.commissionTrend}
          sparklineData={stats.commissionSpark}
          icon={<Percent className="w-4 h-4" />}
          onClick={() => navigate('/affiliate/revenue')}
        />
        <StatCard
          label="Patients referred"
          value={stats.patientsReferred}
          trendPercent={stats.patientsTrend}
          sparklineData={stats.patientsSpark}
          icon={<Users className="w-4 h-4" />}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">Trend · last 30 days</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                AOV {formatCurrency(stats.aov)} · commission is markup over base price
              </p>
            </div>
            <div className="flex rounded-full border border-[var(--border)] p-0.5">
              {(['revenue', 'orders', 'commission'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMetric(id)}
                  className={`px-3 py-1.5 text-xs rounded-full capitalize transition-colors ${
                    metric === id
                      ? 'bg-[#F5A623]/15 text-[var(--text)] font-medium'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.series30} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="affArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F5A623" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#F5A623" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(v) =>
                    metric === 'orders' ? String(v) : `$${Math.round(v / 1000)}k`
                  }
                />
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    metric === 'orders'
                      ? String(value ?? 0)
                      : formatCurrency(Number(value ?? 0)),
                    metricLabel,
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="#F5A623"
                  strokeWidth={2}
                  fill="url(#affArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold mb-1">Order status mix</h2>
          <p className="text-xs text-[var(--muted)] mb-4">Pipeline across referred orders</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusMix}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={2}
                >
                  {charts.statusMix.map((row) => (
                    <Cell key={row.status} fill={STATUS_COLORS[row.status] || '#9B98A3'} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {charts.statusMix.slice(0, 4).map((row) => (
              <div key={row.status} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: STATUS_COLORS[row.status] || '#9B98A3' }}
                  />
                  {row.status}
                </span>
                <span className="tabular-nums font-medium">{row.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Top products</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Revenue share from assigned catalog</p>
            </div>
            <Link to="/affiliate/products" className="text-xs font-medium text-[#F5A623] hover:underline">
              Manage prices ↗
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={charts.byProduct}
                layout="vertical"
                margin={{ top: 0, right: 12, left: 8, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fill: 'var(--muted)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#F5A623" radius={[0, 8, 8, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            <Link to="/affiliate/orders" className="text-xs font-medium text-[#F5A623] hover:underline">
              View all ↗
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {recentOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--muted)]">No referred orders yet</p>
            ) : (
              recentOrders.map((o) => (
                <div key={o.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{o.patientName}</div>
                    <div className="text-[11px] text-[var(--muted)] truncate">
                      {o.productName} · {formatDate(o.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-medium tabular-nums">{formatCurrency(o.amount)}</div>
                    <Badge variant={getStatusBadgeVariant(o.status)} className="mt-1">
                      {o.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Package className="w-4 h-4 text-[#F5A623]" />
            Catalog
          </div>
          <div className="mt-3 text-2xl font-semibold tabular-nums">{stats.assignedProducts}</div>
          <p className="mt-1 text-xs text-[var(--muted)]">{stats.customPrices} custom prices set</p>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Production domain</div>
          <div className="mt-2 text-sm font-mono truncate">{host || 'Not configured'}</div>
          {affiliate.status === 'Active' && affiliate.setupFeePaid !== false ? (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-xs font-medium text-[#F5A623] hover:underline"
            >
              Open live shop ↗
            </a>
          ) : (
            <p className="mt-3 text-xs text-[var(--muted)]">
              The storefront opens after the setup fee is paid and admin approval.
            </p>
          )}
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Commission</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums">Markup</div>
          <p className="mt-1 text-xs text-[var(--muted)]">Sell price minus Becoming base price</p>
        </Card>
      </div>

      {data.note && (
        <p className="text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-xl px-4 py-3">
          {data.note}
        </p>
      )}
    </PageTransition>
  );
};
