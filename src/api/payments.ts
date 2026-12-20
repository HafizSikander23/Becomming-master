import { apiRequest } from './client';
import type { PaymentTransaction } from '../types';

export async function fetchAdminPayments(params?: {
  status?: string;
  method?: string;
  kind?: string;
  partnerId?: string;
  q?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.method && params.method !== 'ALL') qs.set('method', params.method);
  if (params?.kind && params.kind !== 'ALL') qs.set('kind', params.kind);
  if (params?.partnerId && params.partnerId !== 'ALL') qs.set('partnerId', params.partnerId);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs}` : '';
  return apiRequest<{ success: boolean; data: PaymentTransaction[] }>(`/api/v1/payments${suffix}`);
}
