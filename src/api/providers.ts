import { apiRequest } from './client';
import type { Provider } from '../types';

interface ListResponse {
  success: boolean;
  data: Provider[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface OneResponse {
  success: boolean;
  data: Provider;
}

export type ProviderWritePayload = Omit<
  Provider,
  'id' | 'consultsCompleted' | 'avgReviewHours' | 'joinedDate' | 'lastActiveAt'
> & {
  phone?: string | null;
  notes?: string | null;
};

export async function listProviders(params: {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  specialty?: string;
  state?: string;
} = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== 'ALL') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return apiRequest<ListResponse>(`/api/v1/providers${qs ? `?${qs}` : ''}`);
}

export async function createProvider(payload: ProviderWritePayload) {
  return apiRequest<OneResponse>('/api/v1/providers', {
    method: 'POST',
    body: payload,
  });
}

export async function updateProvider(id: string, payload: Partial<ProviderWritePayload>) {
  return apiRequest<OneResponse>(`/api/v1/providers/${id}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function deleteProvider(id: string) {
  return apiRequest<{ success: boolean; message: string }>(`/api/v1/providers/${id}`, {
    method: 'DELETE',
  });
}
