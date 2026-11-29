import React from 'react';
import { cn } from '../../utils/format';

export const fieldControlClass =
  'field-control';

interface FieldProps {
  label?: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}) => {
  return (
    <div className={cn('flex flex-col gap-1.5 min-w-0', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-xs font-medium text-[var(--muted)]"
        >
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-[var(--status-danger)]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[var(--muted)]">{hint}</p>
      ) : null}
    </div>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input: React.FC<InputProps> = ({ error, className, ...props }) => {
  return (
    <input
      className={cn(
        'field-control',
        error && 'field-control-error',
        className
      )}
      {...props}
    />
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea: React.FC<TextareaProps> = ({ error, className, ...props }) => {
  return (
    <textarea
      className={cn(
        'field-control !h-auto py-2.5 min-h-[88px] resize-y',
        error && 'field-control-error',
        className
      )}
      {...props}
    />
  );
};
