import React from 'react';
import { X } from 'lucide-react';

export interface ActiveFilterChip {
  key: string;
  label: string;
  value: string;
  onRemove: () => void;
}

interface FilterChipsProps {
  chips: ActiveFilterChip[];
  onClearAll: () => void;
}

export const FilterChips: React.FC<FilterChipsProps> = ({ chips, onClearAll }) => {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#F5A623]/12 border border-[#F5A623]/30 text-xs text-[var(--text)] hover:bg-[#F5A623]/20 transition-colors cursor-pointer"
        >
          <span className="text-[var(--muted)]">{chip.label}:</span>
          <span className="font-medium">{chip.value}</span>
          <X className="w-3 h-3 text-[#F5A623] ml-0.5" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-medium text-[#F5A623] hover:underline px-1.5 py-1 cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );
};
