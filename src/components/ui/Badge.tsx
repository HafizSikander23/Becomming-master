import React from 'react';
import { cn } from '../../utils/format';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success: 'bg-[#3DDC97]/12 text-[#1FA870] dark:text-[#3DDC97] border border-[#3DDC97]/25',
  warning: 'bg-[#FFB020]/12 text-[#C47A00] dark:text-[#FFB020] border border-[#FFB020]/25',
  danger: 'bg-[#FF5C6C]/12 text-[#D63647] dark:text-[#FF5C6C] border border-[#FF5C6C]/25',
  info: 'bg-[#5CA8FF]/12 text-[#236EC9] dark:text-[#5CA8FF] border border-[#5CA8FF]/25',
  neutral: 'bg-[#8B8A94]/12 text-[#5E5D66] dark:text-[#A5A4B0] border border-[#8B8A94]/25',
  gold: 'bg-[#F5A623]/14 text-[#B8741A] dark:text-[#FFD27A] border border-[#F5A623]/30',
};

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-[8px] text-xs font-medium whitespace-nowrap shrink-0 leading-5',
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
    case 'resolved':
      return 'success';
    case 'Pending':
    case 'Under Review':
    case 'Onboarding':
    case 'Contacted':
    case 'Low Activity':
    case 'warning':
      return 'warning';
    case 'Flagged':
    case 'Cancelled':
    case 'Refunded':
    case 'Lost':
    case 'critical':
      return 'danger';
    case 'Sent to Pharmacy':
    case 'Shipped':
    case 'Qualified':
    case 'Consultation Scheduled':
    case 'info':
    case 'acknowledged':
      return 'info';
    case 'New':
      return 'gold';
    default:
      return 'neutral';
  }
}
