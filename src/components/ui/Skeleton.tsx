import React from 'react';
import { cn } from '../../utils/format';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => {
  return <div className={cn('rounded-[10px] skeleton-shimmer', className)} aria-hidden="true" />;
};

export const StatCardSkeleton: React.FC = () => (
  <div className="rounded-[16px] bg-[var(--surface)] border border-[var(--border)] p-5 space-y-4">
    <div className="flex items-center justify-between">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-9 w-9 rounded-[10px]" />
    </div>
    <div className="flex items-end justify-between">
      <div className="space-y-2.5">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-4 w-20" />
      </div>
      <Skeleton className="h-10 w-20" />
    </div>
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <div className="rounded-[16px] bg-[var(--surface)] border border-[var(--border)] overflow-hidden">
    <div className="p-4 border-b border-[var(--border)] flex items-center justify-between gap-4">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-9 w-28" />
    </div>
    <div className="divide-y divide-[var(--border)]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="space-y-1.5 flex-1 max-w-xs">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-24 hidden md:block" />
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  </div>
);
