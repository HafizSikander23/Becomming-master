import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/format';

interface StepperProps {
  steps: string[];
  currentStep: number; // 0-indexed
  onStepClick?: (index: number) => void;
}

export const Stepper: React.FC<StepperProps> = ({ steps, currentStep, onStepClick }) => {
  return (
    <div className="flex items-center justify-between gap-2 w-full">
      {steps.map((label, idx) => {
        const isCompleted = idx < currentStep;
        const isCurrent = idx === currentStep;
        return (
          <React.Fragment key={label}>
            <button
              type="button"
              disabled={!onStepClick || idx > currentStep}
              onClick={() => onStepClick?.(idx)}
              className={cn(
                'flex items-center gap-2 text-left transition-opacity disabled:cursor-default',
                onStepClick && idx <= currentStep ? 'cursor-pointer' : ''
              )}
            >
              <span
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-all',
                  isCompleted
                    ? 'bg-gold-gradient text-[#16120B]'
                    : isCurrent
                    ? 'border-2 border-[#F5A623] text-[#F5A623] bg-[#F5A623]/10'
                    : 'border border-[var(--border)] text-[var(--muted)] bg-[var(--elevated)]'
                )}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </span>
              <span
                className={cn(
                  'text-xs font-medium hidden sm:inline whitespace-nowrap',
                  isCurrent ? 'text-[var(--text)]' : 'text-[var(--muted)]'
                )}
              >
                {label}
              </span>
            </button>
            {idx < steps.length - 1 && (
              <div className="flex-1 h-[1.5px] bg-[var(--border)] overflow-hidden rounded-full min-w-[16px]">
                <div
                  className="h-full bg-gold-gradient transition-all duration-300"
                  style={{ width: isCompleted ? '100%' : '0%' }}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
