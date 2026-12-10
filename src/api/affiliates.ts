import { apiRequest } from './client';
import type { Partner, PartnerProductAssignment } from '../types';

export interface AffiliateStorefront {
  brandName: string;
  tagline?: string | null;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  accentColor: string;
  supportEmail?: string;
  subdomain: string;
  customDomain?: string;
  isPublished: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
}

export interface AffiliateAccount {
  legalName?: string;
  billingEmail?: string;
  taxIdMasked?: string;
  payoutMethod: 'ach' | 'paypal' | 'wire' | 'check';
  payoutEmail?: string;
  bankName?: string;
  accountLast4?: string;
}

export interface AffiliateCommission {
  defaultType: 'percentage' | 'fixed';
  defaultRate: number;
  rules?: Array<{
    id?: string;
    productId?: string | null;
    productName?: string | null;
    type: 'percentage' | 'fixed';
    rate: number;
  }>;
}

export interface Affiliate extends Partner {
  storefront?: AffiliateStorefront | null;
  domains?: Array<{
    id: string;
    host: string;
    type: 'subdomain' | 'custom';
    isPrimary: boolean;
    verified: boolean;
    sslStatus: string;
  }>;
  account?: AffiliateAccount | null;
  commission?: AffiliateCommission;
  productIds?: string[];
  products?: PartnerProductAssignment[];
}

interface ListResponse {
  success: boolean;
  data: Affiliate[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface OneResponse {
  success: boolean;
  data: Affiliate;
}

export type AffiliateWritePayload = {
  name: string;
  code: string;
  contactName: string;
  email: string;
  phone?: string | null;
  city: string;
  state: string;
  status: Partner['status'];
  tier: Partner['tier'];
  contractStart: string;
  notes?: string | null;
  storefront: AffiliateStorefront;
  account?: AffiliateAccount;
  commission?: AffiliateCommission;
  domains?: Array<{ host: string; type?: 'subdomain' | 'custom'; isPrimary?: boolean }>;
  productIds?: string[];
  products?: Array<{
    productId: string;
    enabled: boolean;
    customPrice?: number | null;
  }>;
};

export async function listAffiliates(params: Record<string, string | number | undefined> = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'ALL') query.set(k, String(v));
  });
  const qs = query.toString();
  return apiRequest<ListResponse>(`/api/v1/affiliates${qs ? `?${qs}` : ''}`);
}

export async function createAffiliate(payload: AffiliateWritePayload) {
  return apiRequest<OneResponse>('/api/v1/affiliates', { method: 'POST', body: payload });
}

export async function updateAffiliate(id: string, payload: Partial<AffiliateWritePayload>) {
  return apiRequest<OneResponse>(`/api/v1/affiliates/${id}`, { method: 'PATCH', body: payload });
}

export async function deleteAffiliate(id: string) {
  return apiRequest<{ success: boolean }>(`/api/v1/affiliates/${id}`, { method: 'DELETE' });
}
