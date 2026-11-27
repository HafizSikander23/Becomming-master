import React from 'react';
import { cn } from '../../utils/format';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  size = 'md',
}) => {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-2.5 select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      )}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          'relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed',
          size === 'sm' ? 'h-5 w-9' : 'h-6 w-11',
          checked ? 'bg-gold-gradient' : 'bg-[var(--elevated)] border border-[var(--border)]'
        )}
      >
        <span
          className={cn(
            'inline-block rounded-full transition-transform duration-200 shadow-sm',
            size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4',
            checked
              ? size === 'sm'
                ? 'translate-x-[18px] bg-[#16120B]'
                : 'translate-x-[22px] bg-[#16120B]'
              : 'translate-x-[3px] bg-[var(--muted)]'
          )}
        />
      </button>
      {label && <span className="text-sm text-[var(--text)]">{label}</span>}
    </label>
  );
};
