import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientOrder } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate } from '../../utils/format';
import { ApiClientError } from '../../api/client';

export const PatientOrderDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<PatientOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await patientPortalApi.fetchPatientOrder(id);
        if (!cancelled) setOrder(res.data);
      } catch (err) {
        if (!cancelled) {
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
      <div className="space-y-4 max-w-4xl">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load order</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
        <Button className="mt-4" variant="secondary" onClick={() => navigate('/patient/orders')}>
          Back to orders
        </Button>
      </Card>
    );
  }

  return (
    <PageTransition className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button
            type="button"
            className="text-sm text-[#B8741A] hover:underline"
            onClick={() => navigate('/patient/orders')}
          >
            Back to orders
          </button>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{formatDate(order.createdAt)}</p>
        </div>
        <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
      </div>

      <Card className="space-y-4">
        {order.items.map((item) => (
          <div key={`${item.productId}-${item.plan}`} className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">{item.name}</div>
              <div className="text-xs text-[var(--muted)]">
                {item.plan} · qty {item.quantity}
              </div>
            </div>
            <div className="text-sm font-medium tabular-nums">{formatCurrency(item.lineTotal)}</div>
          </div>
        ))}
        <div className="border-t border-[var(--border)] pt-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">Subtotal</span>
            <span className="tabular-nums">{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">Shipping</span>
            <span className="tabular-nums">{formatCurrency(order.shipping)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(order.amount)}</span>
          </div>
        </div>
      </Card>

      {order.shippingAddress && (
        <Card>
          <h2 className="text-base font-semibold">Shipping</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {order.shippingAddress.address}
            {order.shippingAddress.apt ? `, ${order.shippingAddress.apt}` : ''}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zip}
          </p>
        </Card>
      )}
    </PageTransition>
  );
};
