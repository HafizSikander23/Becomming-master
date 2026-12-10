import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DollarSign, Percent, Wallet } from 'lucide-react';
import * as affiliatePortalApi from '../../api/affiliatePortal';
import type { AffiliateRevenueData } from '../../api/affiliatePortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/format';
import { ApiClientError } from '../../api/client';

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: '12px',
  color: 'var(--text)',
  fontSize: '12px',
};

function Trend({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <span className={`text-xs font-medium ${up ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'}`}>
      {up ? '+' : ''}
      {value}% vs prior
    </span>
  );
}

export const AffiliateRevenuePage: React.FC = () => {
  const [data, setData] = useState<AffiliateRevenueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState<'30d' | '12m'>('30d');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await affiliatePortalApi.fetchAffiliateRevenue();
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load revenue');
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
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load revenue</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  const series = range === '30d' ? data.series30 : data.series12;

  return (
    <PageTransition className="space-y-6 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Revenue</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Gross referred sales, your commission, and payout readiness.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.preview && <Badge variant="info">Preview metrics</Badge>}
          <div className="flex rounded-full border border-[var(--border)] p-0.5">
            <button
              type="button"
              onClick={() => setRange('30d')}
              className={`px-3 py-1.5 text-xs rounded-full ${
                range === '30d' ? 'bg-[#F5A623]/15 font-medium' : 'text-[var(--muted)]'
              }`}
            >
              30 days
            </button>
            <button
              type="button"
              onClick={() => setRange('12m')}
              className={`px-3 py-1.5 text-xs rounded-full ${
                range === '12m' ? 'bg-[#F5A623]/15 font-medium' : 'text-[var(--muted)]'
              }`}
            >
              12 months
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <DollarSign className="w-4 h-4 text-[#F5A623]" />
            Month revenue
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums">
            {formatCurrency(data.kpis.monthRevenue)}
          </div>
          <div className="mt-2">
            <Trend value={data.kpis.revenueTrend} />
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Percent className="w-4 h-4 text-[#F5A623]" />
            Commission earned
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#F5A623]">
            {formatCurrency(data.kpis.monthCommission)}
          </div>
          <div className="mt-2">
            <Trend value={data.kpis.commissionTrend} />
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Wallet className="w-4 h-4 text-[#F5A623]" />
            Pending payout
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums">
            {formatCurrency(data.kpis.pendingPayout)}
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            via {data.payoutMethod.toUpperCase()} · {data.payoutEmail}
          </p>
        </Card>
        <Card>
          <div className="text-xs text-[var(--muted)]">Paid out YTD</div>
          <div className="mt-3 text-3xl font-semibold tabular-nums">
            {formatCurrency(data.kpis.paidOutYtd)}
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            AOV {formatCurrency(data.kpis.aov)} · conv. {data.kpis.conversionRate}%
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="text-base font-semibold mb-1">Revenue & commission</h2>
        <p className="text-xs text-[var(--muted)] mb-4">
          {range === '30d' ? 'Daily totals for the last 30 days' : 'Monthly totals for the last year'}
        </p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5A623" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#F5A623" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="commFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4B7A68" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#4B7A68" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: 'var(--muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={48}
                tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
              />
              <RechartsTooltip
                contentStyle={tooltipStyle}
                formatter={(value, name) => [
                  formatCurrency(Number(value ?? 0)),
                  name === 'commission' ? 'Commission' : 'Revenue',
                ]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#F5A623"
                strokeWidth={2}
                fill="url(#revFill)"
              />
              <Area
                type="monotone"
                dataKey="commission"
                stroke="#4B7A68"
                strokeWidth={2}
                fill="url(#commFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold mb-1">Product contribution</h2>
          <p className="text-xs text-[var(--muted)] mb-4">Revenue by assigned treatment</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byProduct.slice(0, 8)} margin={{ top: 4, right: 8, left: 0, bottom: 40 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--muted)', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-28}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fill: 'var(--muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                  tickFormatter={(v) => `$${v}`}
                />
                <RechartsTooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#F5A623" radius={[8, 8, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="px-5 pt-5 pb-3">
            <h2 className="text-base font-semibold">Commission by product</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">Share of your earnings</p>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {data.byProduct.map((p) => (
              <div key={p.productId} className="px-5 py-3 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className="mt-1 h-1.5 rounded-full bg-[var(--elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F5A623]"
                      style={{ width: `${Math.min(100, p.share)}%` }}
                    />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-medium tabular-nums">{formatCurrency(p.commission)}</div>
                  <div className="text-[11px] text-[var(--muted)]">{p.share}% · {p.units} units</div>
                </div>
              </div>
            ))}
          </div>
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
