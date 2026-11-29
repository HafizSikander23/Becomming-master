import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/format';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  options?: SelectOption[];
  size?: 'sm' | 'md' | 'lg';
  error?: boolean;
  placeholder?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 text-xs pl-3 pr-8',
  md: 'h-10 text-sm pl-3 pr-9',
  lg: 'h-11 text-sm pl-3.5 pr-9',
} as const;

export const Select: React.FC<SelectProps> = ({
  options,
  size = 'md',
  error = false,
  placeholder,
  className,
  children,
  disabled,
  ...props
}) => {
  return (
    <div
      className={cn(
        'relative inline-flex min-w-0',
        !(className && /(^|\s)(?:[a-z0-9]+:)?w-/.test(className)) && 'w-full',
        className
      )}
    >
      <select
        disabled={disabled}
        className={cn(
          'w-full appearance-none rounded-lg bg-[var(--surface)] border text-[var(--text)] cursor-pointer transition-[border-color,box-shadow] duration-150',
          'hover:border-[color-mix(in_srgb,var(--border)_40%,var(--muted))]',
          'focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_rgba(245,166,35,0.18)]',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[var(--elevated)]',
          SIZE_CLASSES[size],
          error
            ? 'border-[var(--status-danger)] focus:shadow-[0_0_0_3px_rgba(220,59,76,0.15)]'
            : 'border-[var(--border)]'
        )}
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled={props.required}>
            {placeholder}
          </option>
        )}
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      <ChevronDown
        className={cn(
          'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]',
          disabled && 'opacity-50'
        )}
        aria-hidden
      />
    </div>
  );
};
