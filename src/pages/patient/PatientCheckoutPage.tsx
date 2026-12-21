import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as patientPortalApi from '../../api/patientPortal';
import { apiRequest, getAuthToken } from '../../api/client';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { US_STATES } from '../../data/mockData';
import { formatCurrency } from '../../utils/format';
import {
  clearPatientCart,
  patientCartTotal,
  readPatientCart,
  type PatientCartItem,
} from '../../utils/patientCart';
import { ApiClientError } from '../../api/client';

interface PayPalPublicConfig {
  enabled: boolean;
  clientId: string;
  currency: string;
}

type PayPalButtons = {
  Buttons: (options: Record<string, unknown>) => {
    render: (selector: string | HTMLElement) => Promise<void>;
  };
};

function getPayPal(): PayPalButtons | undefined {
  return (window as Window & { paypal?: PayPalButtons }).paypal;
}

async function loadPayPalSdk(clientId: string, currency = 'USD') {
  if (getPayPal()) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load PayPal'));
    document.body.appendChild(script);
  });
}

export const PatientCheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const hostRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<PatientCartItem[]>([]);
  const [error, setError] = useState('');
  const [paypalReady, setPaypalReady] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [apt, setApt] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('TX');
  const [zip, setZip] = useState('');

  const total = useMemo(() => patientCartTotal(items), [items]);
  const formReady =
    firstName && lastName && email.includes('@') && phone && address && city && zip.length >= 5 && items.length > 0;

  useEffect(() => {
    setItems(readPatientCart());
    (async () => {
      try {
        const res = await patientPortalApi.fetchPatientProfile();
        setFirstName(res.data.firstName || '');
        setLastName(res.data.lastName || '');
        setEmail(res.data.email || '');
        setPhone(res.data.phone || '');
        setAddress(res.data.shippingAddress || '');
        setApt(res.data.shippingApt || '');
        setCity(res.data.shippingCity || '');
        setState(res.data.shippingState || 'TX');
        setZip(res.data.shippingZip || '');
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Could not load your account.');
      }
    })();
  }, []);

  useEffect(() => {
    if (!formReady || !hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    host.innerHTML = '';

    (async () => {
      try {
        const config = await apiRequest<{ success: boolean; data: PayPalPublicConfig }>(
          '/api/v1/checkout/paypal-config',
          { auth: false }
        );
        if (!config.data.enabled || !config.data.clientId) {
          throw new Error('PayPal is not configured on the server yet.');
        }
        await loadPayPalSdk(config.data.clientId, config.data.currency || 'USD');
        const paypal = getPayPal();
        if (cancelled || !paypal || !hostRef.current) return;
        await paypal
          .Buttons({
            style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'paypal' },
            createOrder: async () => {
              const token = getAuthToken();
              const created = await apiRequest<{
                success: boolean;
                data: { paypalOrderId: string };
              }>('/api/v1/checkout/paypal/orders', {
                method: 'POST',
                body: {
                  channel: 'landing',
                  items: items.map((item) => ({
                    productId: item.productId,
                    plan: item.plan,
                    quantity: item.quantity,
                  })),
                  customer: {
                    firstName,
                    lastName,
                    email,
                    phone,
                    address,
                    apt,
                    city,
                    state,
                    zip,
                  },
                },
              });
              if (!token) throw new Error('Sign in to buy products.');
              return created.data.paypalOrderId;
            },
            onApprove: async (data: { orderID: string }) => {
              await apiRequest(`/api/v1/checkout/paypal/orders/${encodeURIComponent(data.orderID)}/capture`, {
                method: 'POST',
                auth: false,
              });
              clearPatientCart();
              navigate('/patient/orders');
            },
            onError: () => setError('PayPal payment failed. Please try again.'),
          })
          .render(hostRef.current);
        if (!cancelled) setPaypalReady(true);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to start PayPal checkout.');
      }
    })();

    return () => {
      cancelled = true;
      host.innerHTML = '';
    };
  }, [formReady, items, firstName, lastName, email, phone, address, apt, city, state, zip, navigate]);

  return (
    <PageTransition className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Checkout</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Your account is required. Direct purchases use Becoming pricing unless you signed up from a storefront.
        </p>
      </div>

      {items.length === 0 ? (
        <Card>
          <p className="text-sm text-[var(--muted)]">Your cart is empty.</p>
          <Button className="mt-4" onClick={() => navigate('/patient/products')}>
            Browse products
          </Button>
        </Card>
      ) : (
        <>
          <Card className="space-y-3">
            {items.map((item) => (
              <div key={`${item.productId}-${item.plan}`} className="flex justify-between text-sm">
                <span>
                  {item.name} · {item.plan} · Qty {item.quantity}
                </span>
                <span className="tabular-nums">{formatCurrency(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[var(--border)] pt-3 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(total)}</span>
            </div>
          </Card>

          <Card className="grid gap-3 sm:grid-cols-2">
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" />
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" />
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={email} readOnly placeholder="Email" />
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
            <input className="sm:col-span-2 h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" />
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={apt} onChange={(e) => setApt(e.target.value)} placeholder="Apt" />
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            <select className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={state} onChange={(e) => setState(e.target.value)}>
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <input className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm" value={zip} onChange={(e) => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="ZIP" />
          </Card>

          {error && <p className="text-sm text-[var(--status-danger)]">{error}</p>}
          {!formReady && (
            <p className="text-sm text-[var(--muted)]">Complete shipping details to pay with PayPal.</p>
          )}
          <div ref={hostRef} />
          {formReady && !paypalReady && !error && (
            <p className="text-sm text-[var(--muted)]">Loading PayPal…</p>
          )}
        </>
      )}
    </PageTransition>
  );
};
