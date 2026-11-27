import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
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

const DONUT_COLORS: Record<string, string> = {
  Pending: '#FFB020',
  'Under Review': '#F5A623',
  Approved: '#3DDC97',
  'Sent to Pharmacy': '#5CA8FF',
  Shipped: '#8B7CFF',
  Delivered: '#22C58B',
  Cancelled: '#FF5C6C',
  Refunded: '#8B8A94',
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.currentUser);
  const patients = useAppStore((s) => s.patients);
  const leads = useAppStore((s) => s.leads);
  const orders = useAppStore((s) => s.orders);
  const treatments = useAppStore((s) => s.treatments);
  const pharmacies = useAppStore((s) => s.pharmacies);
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

  const weeklyBarData = useMemo(() => {
    const scale = dateRange === 'quarter' ? 2.4 : dateRange === 'today' ? 0.25 : 1;
    return [
      { day: 'Mon', current: Math.round(142 * scale), previous: Math.round(118 * scale) },
      { day: 'Tue', current: Math.round(168 * scale), previous: Math.round(144 * scale) },
      { day: 'Wed', current: Math.round(194 * scale), previous: Math.round(161 * scale) },
      { day: 'Thu', current: Math.round(181 * scale), previous: Math.round(170 * scale) },
      { day: 'Fri', current: Math.round(215 * scale), previous: Math.round(184 * scale) },
      { day: 'Sat', current: Math.round(129 * scale), previous: Math.round(112 * scale) },
      { day: 'Sun', current: Math.round(114 * scale), previous: Math.round(98 * scale) },
    ];
  }, [dateRange]);

  const funnelData = useMemo(() => {
    const base = dateRange === 'today' ? 0.12 : mult;
    const stages = [
      { stage: 'New', count: Math.max(12, Math.round(640 * base)) },
      { stage: 'Contacted', count: Math.max(9, Math.round(492 * base)) },
      { stage: 'Qualified', count: Math.max(7, Math.round(358 * base)) },
      { stage: 'Consultation', count: Math.max(5, Math.round(264 * base)) },
      { stage: 'Converted', count: Math.max(4, Math.round(204 * base)) },
    ];
    const maxCount = stages[0].count;
    return stages.map((s, idx) => ({
      ...s,
      widthPct: Math.max(18, Math.round((s.count / maxCount) * 100)),
      convRate: idx === 0 ? 100 : Math.round((s.count / stages[idx - 1].count) * 100),
    }));
  }, [dateRange, mult]);

  const orderStatusData = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value: Math.max(value, Math.round(value * (dateRange === 'quarter' ? 4 : dateRange === '30d' ? 2 : 1))),
      color: DONUT_COLORS[name] || '#8B8A94',
    }));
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

  const revenueByState = useMemo(() => {
    const raw = [
      { code: 'FL', name: 'Florida', revenue: 112400 },
      { code: 'TX', name: 'Texas', revenue: 98650 },
      { code: 'CA', name: 'California', revenue: 91200 },
      { code: 'NY', name: 'New York', revenue: 68400 },
      { code: 'CO', name: 'Colorado', revenue: 42800 },
      { code: 'AZ', name: 'Arizona', revenue: 34900 },
    ];
    const max = raw[0].revenue;
    return raw.map((r) => ({
      ...r,
      revenue: Math.round(r.revenue * mult),
      pct: Math.round((r.revenue / max) * 100),
    }));
  }, [mult]);

  const recentOrders = useMemo(() => orders.slice(0, 8), [orders]);

  return (
    <PageTransition className="space-y-6">
      {/* Greeting Header + Date Selector + Quick Actions */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
        <div>
          <h1 className="font-serif-display text-3xl sm:text-[36px] font-semibold tracking-tight text-[var(--text)] leading-tight">
            {greeting}, {firstName}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
            <span>Executive Clinical & Fulfillment Overview</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Last updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <button
              type="button"
              onClick={refresh}
              aria-label="Refresh dashboard data"
              className="inline-flex items-center gap-1 text-[#F5A623] hover:underline cursor-pointer ml-1"
            >
              <RefreshCw className={cn('w-3 h-3', loading && 'animate-spin')} />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
                className="h-9 px-2.5 rounded-[9px] bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)]"
              />
              <span className="text-[var(--muted)]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
                className="h-9 px-2.5 rounded-[9px] bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        {can('patients', 'create') && (
          <Button
            variant="primary"
            size="sm"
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
            leftIcon={<UserPlus className="w-4 h-4 text-[#F5A623]" />}
            onClick={() => navigate('/leads?action=new')}
          >
            Add Lead
          </Button>
        )}
        {can('treatments', 'create') && (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<FlaskConical className="w-4 h-4 text-[#F5A623]" />}
            onClick={() => navigate('/treatments/new')}
          >
            New Treatment
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          rightIcon={<ArrowUpRight className="w-4 h-4" />}
          onClick={() => navigate('/orders?status=Pending')}
        >
          View Pending Orders ({orders.filter((o) => o.status === 'Pending').length})
        </Button>
      </div>

      {/* 6 Animated KPI Stat Cards */}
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

      {/* Primary Charts Row: Large Gold Revenue Area Chart + Weekly Comparison Bar Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Growth & Recurring Velocity
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                B2C subscriptions and B2B executive partner billings
              </p>
            </div>
            <Tabs
              variant="segmented"
              layoutId="dashboard-metric-toggle"
              activeTab={chartMetric}
              onChange={(id) => setChartMetric(id as 'revenue' | 'orders' | 'patients')}
              tabs={[
                { id: 'revenue', label: 'Revenue' },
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
                    <linearGradient id="goldAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F5A623" stopOpacity={0.38} />
                      <stop offset="55%" stopColor="#FFD27A" stopOpacity={0.12} />
                      <stop offset="100%" stopColor="#F5A623" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      chartMetric === 'revenue' ? `$${Math.round(v / 1000)}k` : String(v)
                    }
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => {
                      const num = Number(val ?? 0);
                      return [
                        chartMetric === 'revenue' ? formatCurrency(num) : num.toLocaleString(),
                        chartMetric === 'revenue'
                          ? 'Revenue'
                          : chartMetric === 'orders'
                          ? 'Orders'
                          : 'New Patients',
                      ];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="#F5A623"
                    strokeWidth={2.5}
                    fill="url(#goldAreaFill)"
                    animationDuration={1000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4">
          <div className="mb-6">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
              Weekly Volume
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Current week vs. prior week fulfillment
            </p>
          </div>
          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyBarData} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      color: 'var(--text)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="previous"
                    name="Previous Week"
                    fill="#8B8A94"
                    fillOpacity={0.35}
                    radius={[6, 6, 0, 0]}
                    animationDuration={1000}
                  />
                  <Bar
                    dataKey="current"
                    name="Current Week"
                    fill="#F5A623"
                    radius={[6, 6, 0, 0]}
                    animationDuration={1000}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Secondary Analytics Row: Leads Funnel + Orders by Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Leads Conversion Funnel
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Stage-to-stage progression across assessment & consult pipeline
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/leads')}
              className="text-xs font-medium text-[#F5A623] hover:underline cursor-pointer"
            >
              Open Pipeline
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {funnelData.map((step, idx) => (
                <div key={step.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text)]">{step.stage}</span>
                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="font-semibold text-[var(--text)]">
                        {step.count.toLocaleString()}
                      </span>
                      <span className="text-[var(--muted)] w-16 text-right">
                        {idx === 0 ? '100% top' : `${step.convRate}% step`}
                      </span>
                    </div>
                  </div>
                  <div className="h-7 rounded-[8px] bg-[var(--elevated)] overflow-hidden p-0.5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${step.widthPct}%` }}
                      transition={{ duration: 0.9, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-[6px] bg-gold-gradient"
                      style={{ opacity: 1 - idx * 0.12 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Orders by Status
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Live pipeline breakdown</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-medium text-[#F5A623] hover:underline cursor-pointer"
            >
              All Orders
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : (
            <div className="flex-1 flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-full sm:w-52 h-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="none"
                      animationDuration={1000}
                    >
                      {orderStatusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '10px',
                        color: 'var(--text)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-serif-display text-2xl font-semibold text-[var(--text)] tabular-nums">
                    {orderStatusTotal}
                  </span>
                  <span className="text-[11px] text-[var(--muted)]">Total Orders</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2">
                {orderStatusData.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => navigate(`/orders?status=${encodeURIComponent(item.name)}`)}
                    className="w-full flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-[var(--elevated)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[var(--text)] truncate">{item.name}</span>
                    </div>
                    <span className="font-semibold text-[var(--text)] tabular-nums">
                      {item.value}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Tertiary Row: Top Treatments + Revenue by State + Pharmacy Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Top Treatments
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Ranked by recurring revenue</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/treatments')}
              className="text-xs text-[#F5A623] hover:underline cursor-pointer"
            >
              Catalog
            </button>
          </div>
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
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="font-medium text-[var(--text)] group-hover:text-[#F5A623] transition-colors truncate">
                      {idx + 1}. {t.name}
                    </span>
                    <span className="font-semibold text-[var(--text)] tabular-nums shrink-0">
                      {formatCurrency(t.scaledRevenue)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gold-gradient"
                      style={{ width: `${t.pct}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Revenue by State
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Top performing US telehealth markets</p>
            </div>
          </div>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3.5">
              {revenueByState.map((st) => (
                <div key={st.code} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text)]">
                      {st.name} <span className="text-[var(--muted)]">({st.code})</span>
                    </span>
                    <span className="font-semibold text-[var(--text)] tabular-nums">
                      {formatCurrency(st.revenue)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F5A623]"
                      style={{ width: `${st.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Pharmacy Performance
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Fulfillment speed & volume</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pharmacies')}
              className="text-xs text-[#F5A623] hover:underline cursor-pointer"
            >
              Network
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-[220px] w-full" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                    <th className="pb-2.5 text-left font-medium">Pharmacy</th>
                    <th className="pb-2.5 text-right font-medium">Fulfilled</th>
                    <th className="pb-2.5 text-right font-medium">Avg SLA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {pharmacies.slice(0, 5).map((ph) => (
                    <tr
                      key={ph.id}
                      onClick={() => navigate(`/pharmacies/${ph.id}`)}
                      className="hover:bg-[var(--elevated)]/60 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 pr-2">
                        <div className="font-medium text-[var(--text)] truncate max-w-[155px]">
                          {ph.name}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {ph.state} · {ph.onTimeRate}% on-time
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-[var(--text)]">
                        {Math.round(ph.ordersHandled * (dateRange === 'today' ? 0.04 : mult * 0.35)).toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        <span
                          className={
                            ph.avgFulfillmentHours > 24
                              ? 'text-[#FF5C6C] font-semibold'
                              : 'text-[#3DDC97] font-medium'
                          }
                        >
                          {ph.avgFulfillmentHours}h
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Row: Recent Orders (Last 8) + Recent Activity Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8" padding="none">
          <div className="px-6 py-5 border-b border-[var(--border)] flex items-center justify-between">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Recent Orders
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Latest 8 patient prescriptions & renewals</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/orders')}>
              View All
            </Button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--elevated)]/40 text-xs text-[var(--muted)]">
                    <th className="px-5 py-3 font-medium">Order ID</th>
                    <th className="px-4 py-3 font-medium">Patient</th>
                    <th className="px-4 py-3 font-medium">Treatment</th>
                    <th className="px-4 py-3 font-medium text-right">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/orders/${order.id}`)}
                      className="hover:bg-[var(--elevated)]/65 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#F5A623] whitespace-nowrap">
                        {order.id}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-medium text-[var(--text)]">{order.patientName}</div>
                        <div className="text-xs text-[var(--muted)]">{order.patientState}</div>
                      </td>
                      <td className="px-4 py-3.5 max-w-[220px] truncate text-xs text-[var(--text)]">
                        {order.treatmentName}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-[var(--muted)] whitespace-nowrap tabular-nums">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Recent Activity
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">Live administrative audit stream</p>
            </div>
            {can('settings', 'view') && (
              <button
                type="button"
                onClick={() => navigate('/settings?tab=audit')}
                className="text-xs text-[#F5A623] hover:underline cursor-pointer"
              >
                Full Log
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border)]">
              {auditLogs.slice(0, 7).map((entry) => (
                <div key={entry.id} className="relative">
                  <span className="absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full bg-gold-gradient ring-4 ring-[var(--surface)]" />
                  <div className="text-xs font-semibold text-[var(--text)]">{entry.action}</div>
                  <div className="mt-0.5 text-xs text-[var(--muted)] truncate">{entry.target}</div>
                  <div className="mt-1 text-[11px] text-[var(--muted)]/80">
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
