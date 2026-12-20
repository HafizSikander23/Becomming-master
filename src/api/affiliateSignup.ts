import { apiRequest, setAuthToken } from './client';
import type { ApiAuthUser } from './auth';

export interface AffiliateSignupOffer {
  setupFee: number;
  monthlyFee: number;
  paypal: {
    enabled: boolean;
    clientId: string;
    env: string;
    currency: string;
  };
}

export interface AffiliateSignupResult {
  token: string;
  user: ApiAuthUser;
  affiliate: {
    id: string;
    name: string;
    code: string;
    status: string;
    subdomain: string;
    setupFee: number;
    monthlyFee: number;
    setupFeePaid: boolean;
  };
}

export async function fetchAffiliateSignupOffer() {
  return apiRequest<{ success: boolean; data: AffiliateSignupOffer }>('/api/v1/affiliate-signup/offer', {
    auth: false,
  });
}

export async function submitAffiliateSignup(payload: {
  name: string;
  contactName: string;
  email: string;
  phone?: string;
  city: string;
  state: string;
  subdomain?: string;
  password: string;
  confirmPassword: string;
}) {
  const data = await apiRequest<{ success: boolean; data: AffiliateSignupResult }>(
    '/api/v1/affiliate-signup',
    {
      method: 'POST',
      body: payload,
      auth: false,
    }
  );
  setAuthToken(data.data.token);
  return data;
}

export async function fetchSignupPayPalConfig() {
  const res = await fetchAffiliateSignupOffer();
  return res.data.paypal;
}

export async function createSetupFeePayPalOrder() {
  return apiRequest<{
    success: boolean;
    data: { paypalOrderId?: string; setupFee: number; alreadyPaid?: boolean };
  }>('/api/v1/affiliate-signup/paypal/orders', { method: 'POST' });
}

export async function captureSetupFeePayPalOrder(paypalOrderId: string) {
  return apiRequest<{ success: boolean; data: { paid: boolean; setupFee: number } }>(
    `/api/v1/affiliate-signup/paypal/orders/${encodeURIComponent(paypalOrderId)}/capture`,
    { method: 'POST' }
  );
}

declare global {
  interface Window {
    paypal?: {
      Buttons: (options: Record<string, unknown>) => { render: (el: HTMLElement) => Promise<void> };
    };
  }
}

let sdkPromise: Promise<void> | null = null;

export function loadPayPalSdk(clientId: string, currency = 'USD') {
  if (window.paypal) return Promise.resolve();
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-paypal-sdk="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Unable to load PayPal')));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(currency)}&intent=capture&components=buttons`;
    script.async = true;
    script.dataset.paypalSdk = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error('Unable to load PayPal'));
    };
    document.body.appendChild(script);
  });

  return sdkPromise;
}
