import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Select } from './Select';
import { cn } from '../../utils/format';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).slice(
    Math.max(0, page - 3),
    Math.min(totalPages, Math.max(5, page + 2))
  );

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--border)] text-xs text-[var(--muted)]">
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          Showing <strong className="text-[var(--text)]">{start}–{end}</strong> of{' '}
          <strong className="text-[var(--text)]">{totalItems}</strong>
        </span>
        {onPageSizeChange && (
          <Select
            aria-label="Rows per page"
            size="sm"
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="w-[110px]"
            options={[6, 10, 20, 50].map((s) => ({
              value: String(s),
              label: `${s} / page`,
            }))}
          />
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="h-8 w-8 rounded-lg flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--elevated)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              'h-8 min-w-8 px-2 rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer',
              p === page
                ? 'bg-[var(--accent)] text-white font-semibold'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--elevated)]'
            )}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="h-8 w-8 rounded-lg flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--elevated)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
