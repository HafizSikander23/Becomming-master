import React from 'react';
import { cn } from '../../utils/format';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success:
    'bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] text-[var(--status-success)] border border-[color-mix(in_srgb,var(--status-success)_25%,transparent)]',
  warning:
    'bg-[color-mix(in_srgb,var(--status-warning)_12%,transparent)] text-[var(--status-warning)] border border-[color-mix(in_srgb,var(--status-warning)_25%,transparent)]',
  danger:
    'bg-[color-mix(in_srgb,var(--status-danger)_12%,transparent)] text-[var(--status-danger)] border border-[color-mix(in_srgb,var(--status-danger)_25%,transparent)]',
  info: 'bg-[color-mix(in_srgb,var(--status-info)_12%,transparent)] text-[var(--status-info)] border border-[color-mix(in_srgb,var(--status-info)_25%,transparent)]',
  neutral:
    'bg-[var(--elevated)] text-[var(--muted)] border border-[var(--border)]',
  gold: 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)] border border-[color-mix(in_srgb,var(--accent)_30%,transparent)]',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 leading-5',
        VARIANT_STYLES[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

export function getStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'Active':
    case 'Delivered':
    case 'Approved':
    case 'Converted':
    case 'Succeeded':
    case 'Strategic':
    case 'resolved':
      return 'success';
    case 'Pending':
    case 'Under Review':
    case 'Onboarding':
    case 'Contacted':
    case 'Low Activity':
    case 'Paused':
    case 'Inactive':
    case 'Growth':
    case 'warning':
      return 'warning';
    case 'Flagged':
    case 'Cancelled':
    case 'Refunded':
    case 'Lost':
    case 'Failed':
    case 'Disputed':
    case 'Churned':
    case 'Suspended':
    case 'critical':
      return 'danger';
    case 'Sent to Pharmacy':
    case 'Shipped':
    case 'Qualified':
    case 'Consultation Scheduled':
    case 'Emerging':
    case 'info':
    case 'acknowledged':
      return 'info';
    case 'New':
      return 'gold';
    default:
      return 'neutral';
  }
}
