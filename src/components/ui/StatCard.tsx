import React, { useEffect, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { cn } from '../../utils/format';

interface StatCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  trendPercent: number;
  sparklineData: number[];
  icon: React.ReactNode;
  highlightGold?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  trendPercent,
  sparklineData,
  icon,
  highlightGold = false,
  onClick,
}) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplayValue(value * eased);
      if (progress < 1) rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  const isPositive = trendPercent >= 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(displayValue);

  const chartData = sparklineData.map((v, i) => ({ i, v }));

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-5 flex flex-col justify-between gap-4',
        onClick && 'cursor-pointer card-quiet-hover',
        highlightGold && 'border-[color-mix(in_srgb,var(--accent)_35%,var(--border))]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wide text-[var(--muted)] uppercase">
          {label}
        </span>
        <div
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
            highlightGold
              ? 'bg-[var(--accent)] text-white'
              : 'bg-[var(--elevated)] text-[var(--primary)] border border-[var(--border)]'
          )}
        >
          {icon}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[28px] sm:text-[30px] font-semibold tracking-tight leading-none text-[var(--text)] tabular-nums truncate">
            {prefix}
            {formatted}
            {suffix}
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 text-xs font-medium tabular-nums px-2 py-0.5 rounded-full',
                isPositive
                  ? 'bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-[var(--primary)]'
                  : 'bg-[color-mix(in_srgb,var(--status-danger)_12%,transparent)] text-[var(--status-danger)]'
              )}
            >
              {isPositive ? <TrendingUp className="w-3 h-3 shrink-0" /> : <TrendingDown className="w-3 h-3 shrink-0" />}
              {isPositive ? '+' : ''}
              {trendPercent.toFixed(1)}%
            </span>
            <span className="text-[11px] text-[var(--muted)] whitespace-nowrap">vs prior</span>
          </div>
        </div>

        <div className="w-20 h-11 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={highlightGold ? 'var(--accent)' : isPositive ? 'var(--primary)' : 'var(--status-danger)'}
                strokeWidth={2}
                dot={false}
                isAnimationActive
                animationDuration={800}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
