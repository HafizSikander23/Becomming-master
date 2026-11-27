import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 px-2 rounded-[8px] bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[#F5A623] cursor-pointer"
          >
            {[6, 10, 20, 50].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="h-8 w-8 rounded-[8px] flex items-center justify-center border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] hover:border-[#F5A623]/50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              'h-8 min-w-8 px-2 rounded-[8px] text-xs font-medium tabular-nums transition-colors cursor-pointer',
              p === page
                ? 'bg-gold-gradient text-[#16120B] font-semibold'
                : 'border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] hover:border-[#F5A623]/50'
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
          className="h-8 w-8 rounded-[8px] flex items-center justify-center border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] hover:border-[#F5A623]/50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
