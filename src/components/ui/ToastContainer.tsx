import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

const SPARKLE_PARTICLES = [
  { x: -34, y: -26, delay: 0 },
  { x: 38, y: -28, delay: 0.05 },
  { x: -18, y: -38, delay: 0.08 },
  { x: 18, y: -42, delay: 0.1 },
  { x: 46, y: 12, delay: 0.06 },
  { x: -42, y: 14, delay: 0.12 },
];

export const ToastContainer: React.FC = () => {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const icon = {
            success: <CheckCircle2 className="w-5 h-5 text-[#3DDC97] shrink-0" />,
            error: <AlertCircle className="w-5 h-5 text-[#FF5C6C] shrink-0" />,
            warning: <AlertTriangle className="w-5 h-5 text-[#FFB020] shrink-0" />,
            info: <Info className="w-5 h-5 text-[#5CA8FF] shrink-0" />,
            sparkle: <Sparkles className="w-5 h-5 text-[#FFD27A] shrink-0" />,
          }[toast.variant];

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={`relative pointer-events-auto rounded-[14px] glass-surface border p-4 shadow-2xl flex items-start gap-3 ${
                toast.variant === 'sparkle'
                  ? 'border-[#F5A623]/60 shadow-[0_8px_32px_rgba(245,166,35,0.28)]'
                  : 'border-[var(--border)]'
              }`}
            >
              {toast.variant === 'sparkle' && (
                <div className="pointer-events-none absolute inset-0 overflow-visible">
                  {SPARKLE_PARTICLES.map((p, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 1, x: 24, y: 20, scale: 0.4 }}
                      animate={{ opacity: 0, x: 24 + p.x, y: 20 + p.y, scale: 1.2 }}
                      transition={{ duration: 0.85, delay: p.delay, ease: 'easeOut' }}
                      className="absolute w-2 h-2 rounded-full bg-gold-gradient"
                    />
                  ))}
                </div>
              )}
              {icon}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--text)]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
