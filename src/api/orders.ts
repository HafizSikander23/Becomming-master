import { apiRequest } from './client';
import type { Order } from '../types';

export async function fetchAdminOrders(params?: { status?: string; q?: string }) {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs}` : '';
  return apiRequest<{ success: boolean; data: Order[] }>(`/api/v1/orders${suffix}`);
}

export async function fetchAdminOrder(id: string) {
  return apiRequest<{ success: boolean; data: Order }>(`/api/v1/orders/${encodeURIComponent(id)}`);
}
