import { apiRequest } from './client';

export interface AffiliateFees {
  setupFee: number;
  monthlyFee: number;
}

export async function fetchAffiliateFees() {
  return apiRequest<{ success: boolean; data: AffiliateFees }>('/api/v1/settings/affiliate-fees');
}

export async function updateAffiliateFees(payload: AffiliateFees) {
  return apiRequest<{ success: boolean; data: AffiliateFees }>('/api/v1/settings/affiliate-fees', {
    method: 'PATCH',
    body: payload,
  });
}
