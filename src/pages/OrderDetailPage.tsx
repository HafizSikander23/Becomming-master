import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  Check,
  FlaskConical,
  Send,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { OrderStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { cn, formatCurrency, formatDateTime } from '../utils/format';

const PIPELINE_STEPS: OrderStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Sent to Pharmacy',
  'Shipped',
  'Delivered',
];

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const orders = useAppStore((s) => s.orders);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const addOrderNote = useAppStore((s) => s.addOrderNote);
  const can = useAppStore((s) => s.can);

  const [noteInput, setNoteInput] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);

  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <PageTransition>
        <Card>
          <EmptyState
            title="Order not found"
            description="We could not locate this order ID in the BECOMING registry."
            actionLabel="Back to Orders"
            onAction={() => navigate('/orders')}
          />
        </Card>
      </PageTransition>
    );
  }

  const isTerminalCancelled = order.status === 'Cancelled' || order.status === 'Refunded';
  const currentStepIdx = PIPELINE_STEPS.indexOf(order.status);
  const nextStep =
    !isTerminalCancelled && currentStepIdx >= 0 && currentStepIdx < PIPELINE_STEPS.length - 1
      ? PIPELINE_STEPS[currentStepIdx + 1]
      : null;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    addOrderNote(order.id, noteInput.trim());
    setNoteInput('');
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[#F5A623] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Orders
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)] tabular-nums">
                {order.id}
              </h1>
              <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Created {formatDateTime(order.createdAt)} · Last updated {formatDateTime(order.updatedAt)}
            </p>
          </div>

          {can('orders', 'edit') && (
            <div className="flex flex-wrap items-center gap-2.5">
              {nextStep && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => updateOrderStatus(order.id, nextStep)}
                >
                  Advance to {nextStep}
                </Button>
              )}
              {!isTerminalCancelled && order.status !== 'Delivered' && (
                <Button
                  variant="danger"
                  size="md"
                  leftIcon={<XCircle className="w-4 h-4" />}
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel Order
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Horizontal Animated Progress Tracker */}
      <Card>
        {isTerminalCancelled ? (
          <div className="flex items-center gap-3 text-sm text-[#FF5C6C]">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>
              This order was marked as <strong>{order.status}</strong> on{' '}
              {formatDateTime(order.updatedAt)}.
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[var(--muted)]">
              <span className="font-semibold text-[var(--text)]">Fulfillment Progress</span>
              {order.trackingNumber && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[#F5A623]">
                  <Truck className="w-3.5 h-3.5" />
                  Tracking: {order.trackingNumber}
                </span>
              )}
            </div>

            <div className="relative pt-2 pb-1">
              <div className="hidden sm:block absolute top-6 left-6 right-6 h-[2px] bg-[var(--border)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${Math.max(0, (currentStepIdx / (PIPELINE_STEPS.length - 1)) * 100)}%`,
                  }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full bg-gold-gradient"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-4 relative z-10">
                {PIPELINE_STEPS.map((step, idx) => {
                  const done = idx <= currentStepIdx;
                  const active = idx === currentStepIdx;
                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={!can('orders', 'edit')}
                      onClick={() => updateOrderStatus(order.id, step)}
                      className="flex flex-col items-center text-center group cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={cn(
                          'w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all',
                          done
                            ? 'bg-gold-gradient text-[#16120B] shadow-[0_4px_16px_rgba(245,166,35,0.3)]'
                            : 'bg-[var(--elevated)] border border-[var(--border)] text-[var(--muted)] group-hover:border-[#F5A623]/60',
                          active && 'ring-4 ring-[#F5A623]/25'
                        )}
                      >
                        {done ? <Check className="w-4 h-4" /> : idx + 1}
                      </span>
                      <span
                        className={cn(
                          'mt-2 text-xs font-medium',
                          done ? 'text-[var(--text)]' : 'text-[var(--muted)]'
                        )}
                      >
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Clickable Associated Entity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card hoverable onClick={() => navigate(`/patients/${order.patientId}`)}>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <User className="w-4 h-4" />
            Patient Profile
          </div>
          <div className="font-serif-display text-lg font-semibold text-[var(--text)]">
            {order.patientName}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            {order.patientId} · State: {order.patientState}
          </div>
        </Card>

        <Card hoverable onClick={() => navigate(`/treatments/${order.treatmentId}`)}>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <FlaskConical className="w-4 h-4" />
            Prescribed Treatment
          </div>
          <div className="font-serif-display text-lg font-semibold text-[var(--text)] truncate">
            {order.treatmentName}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            {order.variantLabel} · {order.billingCycle}
          </div>
        </Card>

        <Card hoverable onClick={() => navigate(`/pharmacies/${order.pharmacyId}`)}>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <Building2 className="w-4 h-4" />
            Fulfilling Pharmacy
          </div>
          <div className="font-serif-display text-lg font-semibold text-[var(--text)] truncate">
            {order.pharmacyName}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            Click to view SLA metrics & state licensure
          </div>
        </Card>
      </div>

      {/* Payment Summary + Notes + Status Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] mb-4">
              Payment Breakdown
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Protocol ({order.billingCycle})</dt>
                <dd className="font-medium tabular-nums">
                  {formatCurrency(order.amount - order.consultationFee)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Clinical Consultation</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(order.consultationFee)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Cold-Chain Priority Shipping</dt>
                <dd className="font-medium text-[#3DDC97]">Complimentary</dd>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                <dt className="font-semibold text-[var(--text)]">Total Captured</dt>
                <dd className="font-serif-display text-2xl font-semibold text-gold-gradient tabular-nums">
                  {formatCurrency(order.amount)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="space-y-4">
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
              Order Notes ({order.notes.length})
            </h3>
            {can('orders', 'edit') && (
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add pharmacy or billing note..."
                  className="flex-1 h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
                <Button type="submit" variant="secondary" size="md" leftIcon={<Send className="w-3.5 h-3.5" />}>
                  Add
                </Button>
              </form>
            )}
            <div className="space-y-2.5">
              {order.notes.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">No internal notes recorded for this order.</p>
              ) : (
                order.notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-[10px] bg-[var(--elevated)]/60 border border-[var(--border)] text-xs"
                  >
                    <div className="flex justify-between text-[var(--muted)] mb-1">
                      <span className="font-semibold text-[var(--text)]">{n.author}</span>
                      <span>{formatDateTime(n.createdAt)}</span>
                    </div>
                    <p className="text-[var(--text)]">{n.content}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] mb-5">
            Status History Timeline
          </h3>
          <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border)]">
            {[...order.history].reverse().map((item, idx) => (
              <div key={`${item.status}-${idx}`} className="relative">
                <span className="absolute -left-[22px] top-1 w-3 h-3 rounded-full bg-gold-gradient ring-4 ring-[var(--surface)]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={getStatusBadgeVariant(item.status)}>{item.status}</Badge>
                    <span className="text-xs font-medium text-[var(--text)]">{item.actor}</span>
                  </div>
                  <span className="text-xs text-[var(--muted)] tabular-nums">
                    {formatDateTime(item.timestamp)}
                  </span>
                </div>
                {item.note && (
                  <p className="mt-1.5 text-xs text-[var(--muted)] leading-relaxed">{item.note}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() =>
          updateOrderStatus(order.id, 'Cancelled', 'Cancelled by administrator via Order Detail')
        }
        title="Cancel Prescription Order?"
        description={`Cancel order ${order.id} for ${order.patientName}? Fulfilling pharmacy will be notified immediately.`}
        confirmLabel="Cancel Order"
      />
    </PageTransition>
  );
};
