import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/format';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  layoutId?: string;
  variant?: 'underline' | 'segmented';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  layoutId = 'active-tab-indicator',
  variant = 'underline',
  className,
}) => {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={cn(
          'inline-flex items-center p-1 rounded-[12px] bg-[var(--elevated)] border border-[var(--border)] overflow-x-auto max-w-full',
          className
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-[9px] whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-2',
                isActive ? 'text-[#16120B]' : 'text-[var(--muted)] hover:text-[var(--text)]'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-[9px] bg-gold-gradient shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {tab.icon}
                {tab.label}
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      'text-[11px] tabular-nums',
                      isActive ? 'text-[#16120B]/80' : 'text-[var(--muted)]'
                    )}
                  >
                    ({tab.count})
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-2',
              isActive ? 'text-[var(--text)]' : 'text-[var(--muted)] hover:text-[var(--text)]'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="text-xs text-[var(--muted)] tabular-nums">{tab.count}</span>
            )}
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute left-0 right-0 bottom-0 h-[2px] bg-gold-gradient rounded-full"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};
