import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  variant = 'danger',
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={variant}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div
          className={`w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 ${
            variant === 'danger'
              ? 'bg-[#FF5C6C]/14 text-[#FF5C6C]'
              : 'bg-[#F5A623]/14 text-[#F5A623]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-serif-display text-lg font-semibold text-[var(--text)]">{title}</h4>
          <p className="mt-1.5 text-sm text-[var(--muted)] leading-relaxed">{description}</p>
        </div>
      </div>
    </Modal>
  );
};
