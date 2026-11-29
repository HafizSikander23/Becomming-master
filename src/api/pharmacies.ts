import { apiRequest } from './client';
import type { Pharmacy } from '../types';

interface ListResponse {
  success: boolean;
  data: Pharmacy[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface OneResponse {
  success: boolean;
  data: Pharmacy;
}

export type PharmacyWritePayload = Omit<
  Pharmacy,
  'id' | 'ordersHandled' | 'avgFulfillmentHours' | 'onTimeRate' | 'errorRate' | 'monthlyTrend'
>;

export async function listPharmacies(params: Record<string, string | number | undefined> = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'ALL') query.set(k, String(v));
  });
  const qs = query.toString();
  return apiRequest<ListResponse>(`/api/v1/pharmacies${qs ? `?${qs}` : ''}`);
}

export async function createPharmacy(payload: PharmacyWritePayload) {
  return apiRequest<OneResponse>('/api/v1/pharmacies', { method: 'POST', body: payload });
}

export async function updatePharmacy(id: string, payload: Partial<PharmacyWritePayload>) {
  return apiRequest<OneResponse>(`/api/v1/pharmacies/${id}`, { method: 'PATCH', body: payload });
}

export async function deletePharmacy(id: string) {
  return apiRequest<{ success: boolean }>(`/api/v1/pharmacies/${id}`, { method: 'DELETE' });
}
