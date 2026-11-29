import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Clock,
  DollarSign,
  FlaskConical,
  Percent,
  Plus,
  RefreshCw,
  ShoppingBag,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { Tabs } from '../components/ui/Tabs';
import { Skeleton, StatCardSkeleton } from '../components/ui/Skeleton';
import type { DateRangePreset } from '../types';
import { cn, formatCurrency, formatDate, formatRelativeTime } from '../utils/format';

const RANGE_MULTIPLIERS: Record<DateRangePreset, number> = {
  today: 0.08,
  '7d': 0.28,
  '30d': 1,
  quarter: 2.85,
  custom: 1.45,
};

const RANGE_LABELS: { id: DateRangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'quarter', label: 'Quarter' },
  { id: 'custom', label: 'Custom' },
];

/** Tessic palette: orange accent, forest green, soft neutrals */
const STATUS_COLORS: Record<string, string> = {
  Pending: '#FF5C2A',
  'Under Review': '#F59E7A',
  Approved: '#1A3D32',
  'Sent to Pharmacy': '#4B7A68',
  Shipped: '#7FA392',
  Delivered: '#B9CFC4',
  Cancelled: '#D64545',
  Refunded: '#B3ADA3',
};

const PLAN_MIX = [
  { label: 'Monthly', share: 46, color: 'var(--primary)' },
  { label: 'Quarterly', share: 31, color: 'var(--accent)' },
  { label: 'Annual', share: 23, color: '#B9CFC4' },
];

const CHART_METRIC_LABEL = {
  revenue: 'MRR',
  orders: 'Orders',
  patients: 'New Patients',
} as const;

const MONO_LABEL = 'font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]';

const CardHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 mb-5">
    <div className="min-w-0">
      <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">{title}</h2>
      {subtitle && <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

const LinkButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="shrink-0 text-xs font-medium text-[var(--primary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
  >
    {children} <span aria-hidden="true">↗</span>
  </button>
);

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: '12px',
  color: 'var(--text)',
  fontSize: '12px',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.currentUser);
  const patients = useAppStore((s) => s.patients);
  const leads = useAppStore((s) => s.leads);
  const orders = useAppStore((s) => s.orders);
  const treatments = useAppStore((s) => s.treatments);
  const partners = useAppStore((s) => s.partners);
  const auditLogs = useAppStore((s) => s.auditLogs);
  const can = useAppStore((s) => s.can);

  const { loading, lastUpdated, refresh } = useSimulatedLoading(600);
  const [dateRange, setDateRange] = useState<DateRangePreset>('30d');
  const [customStart, setCustomStart] = useState('2026-10-15');
  const [customEnd, setCustomEnd] = useState('2026-11-27');
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders' | 'patients'>('revenue');

  const mult = RANGE_MULTIPLIERS[dateRange];

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const firstName = currentUser?.name.split(' ')[0] ?? 'Executive';

  // Compute dynamic KPIs driven by both real mock store counts and selected date range
  const stats = useMemo(() => {
    const basePatients = 1840 + patients.length;
    const baseOrders = 920 + orders.length;
    const activeLeadsCount = leads.filter((l) => l.stage !== 'Converted' && l.stage !== 'Lost').length;
    const baseActiveLeads = 148 + activeLeadsCount;
    const baseRevenue = treatments.reduce((sum, t) => sum + t.monthlyRevenue, 0);
    const pendingCount = orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Under Review'
    ).length;

    return {
      totalPatients: Math.max(patients.length, Math.round(basePatients * (dateRange === 'today' ? 0.04 : mult))),
      totalOrders: Math.max(orders.length, Math.round(baseOrders * mult)),
      activeLeads: Math.max(activeLeadsCount, Math.round(baseActiveLeads * (dateRange === 'today' ? 0.18 : mult * 0.85))),
      revenue: Math.round(baseRevenue * mult),
      conversionRate: Number((31.4 + (dateRange === 'quarter' ? 2.1 : dateRange === 'today' ? -1.2 : 0.8)).toFixed(1)),
      pendingOrders: Math.max(pendingCount, Math.round(pendingCount * (dateRange === 'quarter' ? 3.2 : dateRange === 'today' ? 1 : 1.8))),
    };
  }, [patients.length, orders, leads, treatments, dateRange, mult]);

  const areaSeries = useMemo(() => {
    const labels =
      dateRange === 'today'
        ? ['6 AM', '9 AM', '12 PM', '3 PM', '6 PM', '9 PM']
        : dateRange === '7d'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : dateRange === 'quarter'
        ? ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12']
        : ['Nov 1', 'Nov 5', 'Nov 9', 'Nov 13', 'Nov 17', 'Nov 21', 'Nov 25', 'Nov 27'];

    return labels.map((label, idx) => {
      const wave = 0.82 + Math.sin(idx * 0.75) * 0.16 + idx * 0.045;
      return {
        label,
        revenue: Math.round(48000 * (dateRange === 'today' ? 0.14 : dateRange === '7d' ? 0.35 : dateRange === 'quarter' ? 2.2 : 1.15) * wave),
        orders: Math.round(112 * (dateRange === 'today' ? 0.16 : dateRange === '7d' ? 0.42 : dateRange === 'quarter' ? 2.1 : 1.1) * wave),
        patients: Math.round(46 * (dateRange === 'today' ? 0.18 : dateRange === '7d' ? 0.45 : dateRange === 'quarter' ? 2.0 : 1.1) * wave),
      };
    });
  }, [dateRange]);

  const seriesTotal = useMemo(
    () => areaSeries.reduce((sum, p) => sum + p[chartMetric], 0),
    [areaSeries, chartMetric]
  );

  // Subscription health, derived from existing stats
  const health = useMemo(() => {
    const activePlans = Math.round(stats.totalPatients * 0.62);
    const retention = Number(Math.min(97, 84 + stats.conversionRate * 0.28).toFixed(1));
    const pendingRebills = stats.pendingOrders;
    const rebillValue = Math.round(stats.revenue * 0.06);
    const mrr = Math.round(stats.revenue / Math.max(mult, 0.08));
    return { activePlans, retention, pendingRebills, rebillValue, mrr };
  }, [stats, mult]);

  const partnerRows = useMemo(
    () => [...partners].sort((a, b) => b.monthlyRevenue - a.monthlyRevenue).slice(0, 6),
    [partners]
  );

  const partnerTotals = useMemo(
    () => ({
      count: partners.length,
      referred: partners.reduce((sum, p) => sum + p.patientsReferred, 0),
      mrr: partners.reduce((sum, p) => sum + p.monthlyRevenue, 0),
    }),
    [partners]
  );

  const orderStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        value: Math.max(value, Math.round(value * (dateRange === 'quarter' ? 4 : dateRange === '30d' ? 2 : 1))),
        color: STATUS_COLORS[name] || '#B3ADA3',
      }))
      .sort((a, b) => b.value - a.value);
  }, [orders, dateRange]);

  const orderStatusTotal = orderStatusData.reduce((acc, d) => acc + d.value, 0);

  const topTreatments = useMemo(() => {
    const sorted = [...treatments].sort((a, b) => b.monthlyRevenue - a.monthlyRevenue).slice(0, 5);
    const maxRev = sorted[0]?.monthlyRevenue || 1;
    return sorted.map((t) => ({
      ...t,
      scaledRevenue: Math.round(t.monthlyRevenue * mult),
      pct: Math.round((t.monthlyRevenue / maxRev) * 100),
    }));
  }, [treatments, mult]);

  const recentOrders = useMemo(() => orders.slice(0, 8), [orders]);
  const pendingOrderCount = orders.filter((o) => o.status === 'Pending').length;

  return (
    <PageTransition className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
        <div className="min-w-0">
          <div className={MONO_LABEL}>Clinic overview</div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text)]">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            Clinical, subscription and fulfillment performance across your network.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Tabs
            variant="segmented"
            layoutId="dashboard-range-tab"
            activeTab={dateRange}
            onChange={(id) => setDateRange(id as DateRangePreset)}
            tabs={RANGE_LABELS}
          />
          {dateRange === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Start date"
                className="h-9 px-3 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]"
              />
              <span className="text-[var(--muted)]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
                className="h-9 px-3 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]"
              />
            </div>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            aria-label="Refresh dashboard data"
            leftIcon={<RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap items-center gap-2">
        {can('patients', 'create') && (
          <Button
            variant="primary"
            size="sm"
            withArrow
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/patients?action=new')}
          >
            Add Patient
          </Button>
        )}
        {can('leads', 'create') && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<UserPlus className="w-4 h-4 text-[var(--accent)]" />}
            onClick={() => navigate('/leads?action=new')}
          >
            Add Lead
          </Button>
        )}
        {can('treatments', 'create') && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<FlaskConical className="w-4 h-4 text-[var(--accent)]" />}
            onClick={() => navigate('/treatments/new')}
          >
            New Treatment
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          withArrow
          onClick={() => navigate('/orders?status=Pending')}
        >
          Pending orders ({pendingOrderCount})
        </Button>
        <span className="ml-auto hidden md:inline font-mono text-[11px] tracking-wide text-[var(--muted)] tabular-nums">
          UPDATED{' '}
          {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <StatCardSkeleton key={i} />)
          : [
              {
                label: 'Total Patients',
                value: stats.totalPatients,
                trendPercent: 14.2,
                sparkline: [120, 134, 148, 152, 169, 184, 198],
                icon: <Users className="w-4 h-4" />,
                onClick: () => navigate('/patients'),
              },
              {
                label: 'Total Orders',
                value: stats.totalOrders,
                trendPercent: 18.6,
                sparkline: [88, 92, 105, 102, 118, 130, 145],
                icon: <ShoppingBag className="w-4 h-4" />,
                onClick: () => navigate('/orders'),
              },
              {
                label: 'Active Leads',
                value: stats.activeLeads,
                trendPercent: 9.4,
                sparkline: [64, 71, 68, 79, 85, 92, 98],
                icon: <UserPlus className="w-4 h-4" />,
                onClick: () => navigate('/leads'),
              },
              {
                label: 'Revenue',
                value: stats.revenue,
                prefix: '$',
                trendPercent: 22.8,
                sparkline: [210, 240, 265, 290, 325, 368, 412],
                icon: <DollarSign className="w-4 h-4" />,
                highlightGold: true,
                onClick: () => navigate('/orders'),
              },
              {
                label: 'Conversion Rate',
                value: stats.conversionRate,
                suffix: '%',
                decimals: 1,
                trendPercent: 3.1,
                sparkline: [27, 28.4, 29.1, 29.8, 30.5, 31.2, 32.1],
                icon: <Percent className="w-4 h-4" />,
                onClick: () => navigate('/leads'),
              },
              {
                label: 'Pending Orders',
                value: stats.pendingOrders,
                trendPercent: -6.4,
                sparkline: [22, 19, 24, 18, 16, 14, 12],
                icon: <Clock className="w-4 h-4" />,
                onClick: () => navigate('/orders?status=Pending'),
              },
            ].map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              >
                <StatCard
                  label={item.label}
                  value={item.value}
                  prefix={item.prefix}
                  suffix={item.suffix}
                  decimals={item.decimals}
                  trendPercent={item.trendPercent}
                  sparklineData={item.sparkline}
                  icon={item.icon}
                  highlightGold={item.highlightGold}
                  onClick={item.onClick}
                />
              </motion.div>
            ))}
      </div>

      {/* Main grid: growth chart + subscription health */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
            <div>
              <div className={MONO_LABEL}>Growth</div>
              <h2 className="mt-1.5 text-base font-semibold tracking-tight text-[var(--text)]">
                Recurring velocity
              </h2>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-[var(--text)]">
                  {chartMetric === 'revenue' ? formatCurrency(seriesTotal) : seriesTotal.toLocaleString()}
                </span>
                <span className="text-xs text-[var(--muted)]">
                  {CHART_METRIC_LABEL[chartMetric]} in period
                </span>
              </div>
            </div>
            <Tabs
              variant="segmented"
              layoutId="dashboard-metric-toggle"
              activeTab={chartMetric}
              onChange={(id) => setChartMetric(id as 'revenue' | 'orders' | 'patients')}
              tabs={[
                { id: 'revenue', label: 'MRR' },
                { id: 'orders', label: 'Orders' },
                { id: 'patients', label: 'New Patients' },
              ]}
            />
          </div>

          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accentAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
                      <stop offset="65%" stopColor="var(--accent)" stopOpacity={0.06} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      chartMetric === 'revenue' ? `$${Math.round(v / 1000)}k` : String(v)
                    }
                  />
                  <RechartsTooltip
                    contentStyle={tooltipStyle}
                    cursor={{ stroke: 'var(--primary)', strokeOpacity: 0.25, strokeDasharray: '3 3' }}
                    formatter={(val: unknown) => {
                      const num = Number(val ?? 0);
                      return [
                        chartMetric === 'revenue' ? formatCurrency(num) : num.toLocaleString(),
                        CHART_METRIC_LABEL[chartMetric],
                      ];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="var(--accent)"
                    strokeWidth={2}
                    fill="url(#accentAreaFill)"
                    animationDuration={1000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4 flex flex-col">
          <CardHeader
            title="Subscription health"
            subtitle="Active plans, retention and rebills"
            action={<Badge variant="success">Healthy</Badge>}
          />

          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <div className="flex-1 flex flex-col gap-5">
              <div>
                <div className={MONO_LABEL}>Active plans</div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums text-[var(--text)]">
                    {health.activePlans.toLocaleString()}
                  </span>
                  <span className="text-xs text-[var(--muted)]">
                    {formatCurrency(health.mrr)} MRR
                  </span>
                </div>

                <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                  {PLAN_MIX.map((p) => (
                    <div
                      key={p.label}
                      style={{ width: `${p.share}%`, backgroundColor: p.color }}
                      title={`${p.label} ${p.share}%`}
                    />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {PLAN_MIX.map((p) => (
                    <span key={p.label} className="inline-flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                      {p.label} <span className="tabular-nums text-[var(--text)]">{p.share}%</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className={MONO_LABEL}>Retention · 90d</span>
                  <span className="text-sm font-semibold tabular-nums text-[var(--text)]">
                    {health.retention}%
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-[var(--elevated)] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${health.retention}%` }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-[var(--primary)]"
                  />
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4 mt-auto">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className={MONO_LABEL}>Pending rebills</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--accent)]">
                        {health.pendingRebills}
                      </span>
                      <span className="text-xs text-[var(--muted)] tabular-nums">
                        ~{formatCurrency(health.rebillValue)} at risk
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    withArrow
                    onClick={() => navigate('/orders?status=Pending')}
                  >
                    Review
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Second row: partners table + order status */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8" padding="none">
          <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3">
            <div>
              <div className={MONO_LABEL}>Partners</div>
              <h2 className="mt-1.5 text-base font-semibold tracking-tight text-[var(--text)]">
                Brands & referral partners
              </h2>
            </div>
            {can('partners', 'view') && <LinkButton onClick={() => navigate('/partners')}>All partners</LinkButton>}
          </div>

          {loading ? (
            <div className="px-6 pb-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : partnerRows.length === 0 ? (
            <div className="px-6 pb-8 text-sm text-[var(--muted)]">No partners yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-[var(--border)] bg-[var(--elevated)]/50 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    <th className="px-6 py-2.5 font-medium">Partner</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium text-right">Patients referred</th>
                    <th className="px-6 py-2.5 font-medium text-right">MRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {partnerRows.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => navigate('/partners')}
                      className="hover:bg-[var(--elevated)]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="font-medium text-[var(--text)]">{p.name}</div>
                        <div className="text-xs text-[var(--muted)]">
                          <span className="font-mono">{p.code}</span> · {p.tier}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={getStatusBadgeVariant(p.status)}>{p.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--text)]">
                        {p.patientsReferred.toLocaleString()}
                      </td>
                      <td className="px-6 py-3 text-right font-semibold tabular-nums text-[var(--text)]">
                        {formatCurrency(p.monthlyRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--border)] bg-[var(--elevated)]/50 text-sm font-semibold">
                    <td className="px-6 py-3 text-[var(--text)]">
                      Total{' '}
                      <span className="font-mono text-[11px] font-normal text-[var(--muted)]">
                        · {partnerTotals.count} partners
                      </span>
                    </td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--text)]">
                      {partnerTotals.referred.toLocaleString()}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums text-[var(--primary)]">
                      {formatCurrency(partnerTotals.mrr)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Orders by status"
            subtitle={`${orderStatusTotal.toLocaleString()} orders in pipeline`}
            action={<LinkButton onClick={() => navigate('/orders')}>All orders</LinkButton>}
          />

          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : orderStatusData.length === 0 ? (
            <div className="text-sm text-[var(--muted)]">No orders yet.</div>
          ) : (
            <div className="space-y-4">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                {orderStatusData.map((item) => (
                  <div
                    key={item.name}
                    title={`${item.name}: ${item.value}`}
                    style={{
                      width: `${(item.value / Math.max(orderStatusTotal, 1)) * 100}%`,
                      backgroundColor: item.color,
                    }}
                  />
                ))}
              </div>
              <div className="divide-y divide-[var(--border)]">
                {orderStatusData.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => navigate(`/orders?status=${encodeURIComponent(item.name)}`)}
                    className="w-full flex items-center justify-between text-sm py-2.5 hover:bg-[var(--elevated)]/60 transition-colors cursor-pointer rounded-lg px-1.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[var(--text)] truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="text-xs text-[var(--muted)]">
                        {Math.round((item.value / Math.max(orderStatusTotal, 1)) * 100)}%
                      </span>
                      <span className="font-semibold text-[var(--text)] w-8 text-right">{item.value}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Third row: treatments, recent orders, activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Top treatments"
            subtitle="Ranked by recurring revenue"
            action={<LinkButton onClick={() => navigate('/treatments')}>Catalog</LinkButton>}
          />
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {topTreatments.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(`/treatments/${t.id}`)}
                  className="w-full text-left cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="font-medium text-[var(--text)] truncate group-hover:text-[var(--primary)] transition-colors">
                      <span className="font-mono text-[var(--muted)] mr-1.5">{String(idx + 1).padStart(2, '0')}</span>
                      {t.name}
                    </span>
                    <span className="font-semibold text-[var(--text)] tabular-nums shrink-0">
                      {formatCurrency(t.scaledRevenue)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--elevated)] overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        idx === 0 ? 'bg-[var(--accent)]' : 'bg-[var(--primary)]'
                      )}
                      style={{ width: `${t.pct}%`, opacity: idx === 0 ? 1 : 0.9 - idx * 0.12 }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="xl:col-span-6" padding="none">
          <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">Recent orders</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Latest 8 prescriptions & renewals</p>
            </div>
            <LinkButton onClick={() => navigate('/orders')}>View all</LinkButton>
          </div>

          {loading ? (
            <div className="px-6 pb-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-[var(--border)] bg-[var(--elevated)]/50 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                    <th className="px-6 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Patient</th>
                    <th className="px-4 py-2.5 font-medium text-right">Amount</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-6 py-2.5 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="hover:bg-[var(--elevated)]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3 font-mono text-xs font-semibold text-[var(--primary)] whitespace-nowrap">
                        {order.id}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-medium text-[var(--text)]">{order.patientName}</div>
                        <div className="text-xs text-[var(--muted)] max-w-[180px] truncate">
                          {order.treatmentName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
                      </td>
                      <td className="px-6 py-3 text-right text-xs text-[var(--muted)] whitespace-nowrap tabular-nums">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader
            title="Recent activity"
            subtitle="Administrative audit stream"
            action={
              can('settings', 'view') ? (
                <LinkButton onClick={() => navigate('/settings?tab=audit')}>Full log</LinkButton>
              ) : undefined
            }
          />

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[4px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--border)]">
              {auditLogs.slice(0, 6).map((entry) => (
                <div key={entry.id} className="relative">
                  <span className="absolute -left-[20px] top-1.5 w-2 h-2 rounded-full bg-[var(--accent)] ring-4 ring-[var(--surface)]" />
                  <div className="text-xs font-semibold text-[var(--text)]">{entry.action}</div>
                  <div className="mt-0.5 text-xs text-[var(--muted)] truncate">{entry.target}</div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--muted)]/80">
                    {entry.actorName} · {formatRelativeTime(entry.timestamp)}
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
