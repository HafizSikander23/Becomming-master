import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../utils/format';

const DURATION: Record<string, number> = {
  success: 3800,
  error: 5200,
  warning: 4500,
  info: 3800,
  sparkle: 5000,
};

const ACCENT: Record<string, string> = {
  success: 'var(--status-success)',
  error: 'var(--status-danger)',
  warning: 'var(--status-warning)',
  info: 'var(--status-info)',
  sparkle: 'var(--accent)',
};

const ToastItem: React.FC<{
  id: string;
  title: string;
  description?: string;
  variant: string;
  onDismiss: (id: string) => void;
}> = ({ id, title, description, variant, onDismiss }) => {
  const duration = DURATION[variant] ?? 3800;
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const accent = ACCENT[variant] ?? 'var(--border)';

  useEffect(() => {
    if (paused) return;
    const stepMs = 40;
    const delta = (100 * stepMs) / duration;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev - delta;
        if (next <= 0) {
          window.clearInterval(timer);
          onDismiss(id);
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [paused, duration, id, onDismiss]);

  const icon = {
    success: <CheckCircle2 className="w-4 h-4" style={{ color: accent }} />,
    error: <AlertCircle className="w-4 h-4" style={{ color: accent }} />,
    warning: <AlertTriangle className="w-4 h-4" style={{ color: accent }} />,
    info: <Info className="w-4 h-4" style={{ color: accent }} />,
    sparkle: <Sparkles className="w-4 h-4" style={{ color: accent }} />,
  }[variant] ?? <Info className="w-4 h-4" style={{ color: accent }} />;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 28, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="status"
      className="pointer-events-auto relative overflow-hidden rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_12px_40px_rgba(15,23,42,0.18)]"
    >
      <div className="absolute left-0 top-0 bottom-0 w-1" style={{ background: accent }} />
      <div className="flex items-start gap-3 pl-4 pr-3 py-3.5">
        <div
          className="mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)` }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0 pt-0.5">
          <p className="text-sm font-semibold tracking-tight text-[var(--text)]">{title}</p>
          {description && (
            <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed">{description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(id)}
          aria-label="Dismiss notification"
          className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="h-0.5 bg-[var(--elevated)]">
        <div
          className="h-full"
          style={{
            width: `${progress}%`,
            background: accent,
            opacity: paused ? 0.35 : 0.9,
            transition: paused ? 'opacity 0.15s' : 'none',
          }}
        />
      </div>
    </motion.div>
  );
};

export const ToastContainer: React.FC = () => {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-relevant="additions text"
      className={cn(
        'fixed z-[80] flex flex-col gap-2.5 w-[min(100vw-1.5rem,22rem)] pointer-events-none',
        'bottom-4 right-4 sm:bottom-5 sm:right-5'
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            id={toast.id}
            title={toast.title}
            description={toast.description}
            variant={toast.variant}
            onDismiss={dismissToast}
          />
        ))}
      </AnimatePresence>
    </div>,
    document.body
  );
};
