import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../utils/format';

export interface DropdownItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
}

interface DropdownProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: 'left' | 'right';
  className?: string;
}

interface MenuPos {
  top: number;
  left: number;
  minWidth: number;
  openUp: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
  trigger,
  items,
  align = 'right',
  className,
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const actionable = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !item.divider && !item.disabled);

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 208);
    const estimatedHeight = Math.min(items.length * 40 + 16, 320);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.min(Math.max(8, left), window.innerWidth - menuWidth - 8);
    setPos({ top, left, minWidth: menuWidth, openUp });
  }, [align, items.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      return;
    }

    const handleOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (open && pos && menuRef.current) {
      menuRef.current.focus();
    }
  }, [open, pos]);

  const moveActive = (delta: number) => {
    if (actionable.length === 0) return;
    setActiveIndex((prev) => {
      const current = prev < 0 ? (delta > 0 ? -1 : 0) : prev;
      return (current + delta + actionable.length) % actionable.length;
    });
  };

  const activateCurrent = () => {
    if (activeIndex < 0 || activeIndex >= actionable.length) return;
    actionable[activeIndex].item.onClick();
    setOpen(false);
  };

  return (
    <div className={cn('relative inline-block', className)}>
      <div
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActiveIndex(0);
          }
        }}
        className="cursor-pointer"
      >
        {trigger}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                key="dropdown-menu"
                ref={menuRef}
                id={menuId}
                role="menu"
                tabIndex={-1}
                initial={{ opacity: 0, y: pos.openUp ? 4 : -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.openUp ? 4 : -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  top: pos.openUp ? undefined : pos.top,
                  bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
                  left: pos.left,
                  minWidth: pos.minWidth,
                  zIndex: 90,
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    moveActive(1);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    moveActive(-1);
                  } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activateCurrent();
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    setActiveIndex(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    setActiveIndex(actionable.length - 1);
                  }
                }}
                className="rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_16px_40px_rgba(15,23,42,0.18)] py-1.5 max-h-[min(320px,70vh)] overflow-y-auto outline-none"
              >
                {items.map((item, idx) => {
                  const actionablePos = actionable.findIndex((a) => a.idx === idx);
                  const isActive = actionablePos === activeIndex;

                  if (item.divider) {
                    return (
                      <div
                        key={`divider-${idx}`}
                        role="separator"
                        className="my-1.5 mx-2 border-t border-[var(--border)]"
                      />
                    );
                  }

                  return (
                    <button
                      key={`${item.label}-${idx}`}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onMouseEnter={() => setActiveIndex(actionablePos)}
                      onClick={() => {
                        item.onClick();
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full px-3 py-2 text-left text-sm flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none',
                        item.danger ? 'text-[var(--status-danger)]' : 'text-[var(--text)]',
                        isActive &&
                          (item.danger
                            ? 'bg-[color-mix(in_srgb,var(--status-danger)_10%,transparent)]'
                            : 'bg-[var(--elevated)]')
                      )}
                    >
                      {item.icon && (
                        <span
                          className={cn(
                            'shrink-0 w-4 h-4 flex items-center justify-center',
                            item.danger ? 'text-[var(--status-danger)]' : 'text-[var(--muted)]'
                          )}
                        >
                          {item.icon}
                        </span>
                      )}
                      <span className="truncate flex-1">{item.label}</span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
