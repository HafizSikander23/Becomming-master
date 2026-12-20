import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Building2, Check, FlaskConical, Truck, User, XCircle } from 'lucide-react';
import type { Order, OrderStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { cn, formatCurrency, formatDateTime } from '../utils/format';
import { fetchAdminOrder } from '../api/orders';
import { ApiClientError } from '../api/client';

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

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchAdminOrder(id);
        if (!cancelled) setOrder(res.data);
      } catch (err) {
        if (!cancelled) {
          setOrder(null);
          setError(err instanceof ApiClientError ? err.message : 'Failed to load order');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <PageTransition className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </PageTransition>
    );
  }

  if (!order) {
    return (
      <PageTransition>
        <Card>
          <EmptyState
            title="Order not found"
            description={error || 'We could not locate this order ID in the BECOMING registry.'}
            actionLabel="Back to product orders"
            onAction={() => navigate('/orders')}
          />
        </Card>
      </PageTransition>
    );
  }

  const isTerminalCancelled = order.status === 'Cancelled' || order.status === 'Refunded';
  const currentStepIdx = PIPELINE_STEPS.indexOf(order.status);
  const displayId = order.orderNumber || order.id;

  return (
    <PageTransition className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to product orders
        </button>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)] tabular-nums">
                {displayId}
              </h1>
              <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Created {formatDateTime(order.createdAt)} · Last updated {formatDateTime(order.updatedAt)}
            </p>
          </div>
        </div>
      </div>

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
                  const done = currentStepIdx >= 0 && idx <= currentStepIdx;
                  const active = idx === currentStepIdx;
                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <span
                        className={cn(
                          'w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold',
                          done
                            ? 'bg-gold-gradient text-[#16120B] shadow-[0_4px_16px_rgba(245,166,35,0.3)]'
                            : 'bg-[var(--elevated)] border border-[var(--border)] text-[var(--muted)]',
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
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <User className="w-4 h-4" />
            Customer
          </div>
          <div className="text-lg font-semibold text-[var(--text)]">{order.patientName}</div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            {order.patientId} · State: {order.patientState}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <FlaskConical className="w-4 h-4" />
            Treatment
          </div>
          <div className="text-lg font-semibold text-[var(--text)] truncate">{order.treatmentName}</div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            {order.variantLabel} · {order.billingCycle}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-xs text-[#F5A623] font-medium mb-2">
            <Building2 className="w-4 h-4" />
            Fulfilling Pharmacy
          </div>
          <div className="text-lg font-semibold text-[var(--text)] truncate">{order.pharmacyName}</div>
          <div className="mt-1 text-xs text-[var(--muted)]">Assigned from the Heroship catalog</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card>
          <div className="text-xs text-[#F5A623] font-medium mb-2">Affiliate</div>
          <div className="text-lg font-semibold text-[var(--text)]">
            {order.affiliateName || 'Unassigned'}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            Commission is the markup over the Becoming base price.
          </div>
        </Card>
        <Card>
          <div className="text-xs text-[#F5A623] font-medium mb-2">Affiliate commission</div>
          <div className="text-2xl font-semibold tabular-nums text-[#F5A623]">
            {formatCurrency(Number(order.commission || 0))}
          </div>
          <div className="mt-1 text-xs text-[var(--muted)]">
            Base {formatCurrency(Number(order.baseAmount || 0))} · captured{' '}
            {formatCurrency(order.amount)}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h3 className="text-lg font-semibold text-[var(--text)] mb-4">Payment Breakdown</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Protocol ({order.billingCycle})</dt>
                <dd className="font-medium tabular-nums">
                  {formatCurrency(order.amount - order.consultationFee - order.shippingFee)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Clinical Consultation</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(order.consultationFee)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Shipping</dt>
                <dd className="font-medium tabular-nums">
                  {order.shippingFee ? formatCurrency(order.shippingFee) : 'Complimentary'}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                <dt className="font-semibold text-[var(--text)]">Total Captured</dt>
                <dd className="text-2xl font-semibold text-gold-gradient tabular-nums">
                  {formatCurrency(order.amount)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Platform base</dt>
                <dd className="font-medium tabular-nums">
                  {formatCurrency(Number(order.baseAmount || 0))}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Affiliate commission</dt>
                <dd className="font-medium tabular-nums text-[#F5A623]">
                  {formatCurrency(Number(order.commission || 0))}
                </dd>
              </div>
            </dl>
            {order.items && order.items.length > 0 && (
              <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4">
                {order.items.map((item) => (
                  <div key={`${item.productId}-${item.plan}`} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <div className="font-medium text-[var(--text)]">{item.name}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {item.quantity} × {formatCurrency(item.unitPrice)} · base{' '}
                        {formatCurrency(Number(item.baseUnitPrice || 0))}
                      </div>
                    </div>
                    <div className="text-right tabular-nums text-[#F5A623]">
                      {formatCurrency(Number(item.commission || 0))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <h3 className="text-lg font-semibold text-[var(--text)] mb-5">Status History Timeline</h3>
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
    </PageTransition>
  );
};
