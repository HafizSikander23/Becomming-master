import { getStorefrontBaseUrl, getStorefrontRootDomain } from './storefrontUrl';
import { getAuthToken } from '../api/client';

export function isAllowedPatientReturnUrl(value?: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    const storefront = new URL(getStorefrontBaseUrl());
    if (url.origin === storefront.origin) return true;
    if (host === 'localhost' || host === '127.0.0.1') {
      return url.port === '3001' || url.port === storefront.port;
    }
    const root = getStorefrontRootDomain();
    return host === root || host.endsWith(`.${root}`);
  } catch {
    return false;
  }
}

export function isStorefrontCheckoutReturn(value?: string | null) {
  if (!isAllowedPatientReturnUrl(value)) return false;
  try {
    const path = new URL(value as string).pathname.replace(/\/+$/, '') || '/';
    return path === '/checkout';
  } catch {
    return false;
  }
}

export function handoffPatientToStorefront(returnUrl: string) {
  const token = getAuthToken();
  if (!token || !isStorefrontCheckoutReturn(returnUrl)) return false;
  const url = new URL(returnUrl);
  url.hash = `patient_token=${encodeURIComponent(token)}`;
  window.location.assign(url.toString());
  return true;
}

export function readReturnParam(search: string) {
  const params = new URLSearchParams(search);
  return {
    store: (params.get('store') || '').trim().toLowerCase(),
    host: (params.get('host') || '').trim(),
    returnUrl: params.get('return') || '',
  };
}
