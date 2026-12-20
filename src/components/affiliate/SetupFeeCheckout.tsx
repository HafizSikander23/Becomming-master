import React, { useEffect, useRef, useState } from 'react';
import {
  captureSetupFeePayPalOrder,
  createSetupFeePayPalOrder,
  fetchAffiliateSignupOffer,
  loadPayPalSdk,
} from '../../api/affiliateSignup';
import { formatCurrency } from '../../utils/format';

interface SetupFeeCheckoutProps {
  setupFee: number;
  onPaid?: () => void;
}

export const SetupFeeCheckout: React.FC<SetupFeeCheckoutProps> = ({ setupFee, onPaid }) => {
  const host = useRef<HTMLDivElement>(null);
  const onPaidRef = useRef(onPaid);
  const [error, setError] = useState('');
  const [paypalReady, setPaypalReady] = useState(true);

  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  useEffect(() => {
    let cancelled = false;
    const el = host.current;
    if (!el || setupFee <= 0) return;

    el.innerHTML = '';

    (async () => {
      try {
        const offer = await fetchAffiliateSignupOffer();
        if (cancelled) return;
        if (!offer.data.paypal.enabled || !offer.data.paypal.clientId) {
          setPaypalReady(false);
          return;
        }
        await loadPayPalSdk(offer.data.paypal.clientId, offer.data.paypal.currency || 'USD');
        if (cancelled || !window.paypal || !host.current) return;
        await window.paypal
          .Buttons({
            style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'paypal' },
            createOrder: async () => {
              const res = await createSetupFeePayPalOrder();
              if (res.data.alreadyPaid) {
                onPaidRef.current?.();
                return '';
              }
              return res.data.paypalOrderId;
            },
            onApprove: async (data: { orderID: string }) => {
              await captureSetupFeePayPalOrder(data.orderID);
              setError('');
              onPaidRef.current?.();
            },
            onCancel: () => setError('PayPal checkout was cancelled. You can try again.'),
            onError: () => setError('PayPal payment failed. Please try again.'),
          })
          .render(host.current);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to start PayPal.');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (el) el.innerHTML = '';
    };
  }, [setupFee]);

  if (setupFee <= 0) return null;

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--muted)]">
        Pay the {formatCurrency(setupFee)} setup fee with PayPal to finish account creation.
      </p>
      {error && <p className="text-sm text-[#FF5C6C]">{error}</p>}
      {!paypalReady && (
        <p className="text-sm text-[var(--muted)]">
          PayPal is not available right now. Try again after it is enabled.
        </p>
      )}
      <div ref={host} />
    </div>
  );
};
