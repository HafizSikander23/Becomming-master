import { apiRequest } from './client';
import type { Treatment } from '../types';

interface ListResponse {
  success: boolean;
  data: Treatment[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface OneResponse {
  success: boolean;
  data: Treatment;
}

export type ProductWritePayload = Omit<
  Treatment,
  'id' | 'activePatientCount' | 'monthlyRevenue' | 'medications' | 'variants'
> & {
  shortDescription?: string;
  imageUrl?: string;
  basePrice?: number;
  medications?: Array<{
    id?: string;
    name: string;
    dosage: string;
    form: Treatment['medications'][number]['form'];
    strength: string;
    medicationCost: number;
  }>;
  variants?: Array<{
    id?: string;
    label: string;
    dosageTier: string;
    priceDelta: number;
    sku: string;
  }>;
};

export async function listProducts(params: Record<string, string | number | boolean | undefined> = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'ALL') query.set(k, String(v));
  });
  const qs = query.toString();
  return apiRequest<ListResponse>(`/api/v1/products${qs ? `?${qs}` : ''}`);
}

export async function createProduct(payload: Partial<ProductWritePayload>) {
  return apiRequest<OneResponse>('/api/v1/products', { method: 'POST', body: payload });
}

export async function updateProduct(id: string, payload: Partial<ProductWritePayload>) {
  return apiRequest<OneResponse>(`/api/v1/products/${id}`, { method: 'PATCH', body: payload });
}

export async function deleteProduct(id: string) {
  return apiRequest<{ success: boolean }>(`/api/v1/products/${id}`, { method: 'DELETE' });
}
