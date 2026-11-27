import React, { useState } from 'react';
import { cn } from '../../utils/format';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  side?: 'right' | 'top' | 'bottom';
  disabled?: boolean;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  side = 'top',
  disabled = false,
}) => {
  const [visible, setVisible] = useState(false);

  if (disabled) return <>{children}</>;

  const posClass = {
    right: 'left-full top-1/2 -translate-y-1/2 ml-2.5',
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  }[side];

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 px-2.5 py-1.5 rounded-[8px] bg-[#1B1B24] text-[#F5F1E8] border border-[#2A2A35] text-xs font-medium whitespace-nowrap shadow-lg',
            posClass
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
};
