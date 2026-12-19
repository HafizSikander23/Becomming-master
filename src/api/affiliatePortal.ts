import { apiRequest, ApiClientError, getAuthToken } from './client';
import type { Partner } from '../types';

export interface AffiliateChartPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
  commission: number;
  patients?: number;
}

export interface AffiliateProductPerf {
  productId: string;
  name: string;
  category: string;
  units: number;
  revenue: number;
  commission: number;
  share: number;
}

export interface AffiliateOrderRow {
  id: string;
  createdAt: string;
  patientName: string;
  patientState: string;
  productId: string;
  productName: string;
  category: string;
  pharmacyName: string;
  status: string;
  amount: number;
  commission: number;
  billingCycle: string;
}

export interface AffiliateDashboardData {
  affiliate: Partner;
  stats: {
    assignedProducts: number;
    customPrices: number;
    commissionRate: number;
    storefrontPublished: boolean;
    patientsReferred: number;
    monthlyRevenue: number;
    ordersCount: number;
    commissionEarned: number;
    aov: number;
    revenueTrend: number;
    ordersTrend: number;
    commissionTrend: number;
    patientsTrend: number;
    revenueSpark: number[];
    ordersSpark: number[];
    commissionSpark: number[];
    patientsSpark: number[];
  };
  charts: {
    series30: AffiliateChartPoint[];
    byProduct: AffiliateProductPerf[];
    statusMix: Array<{ status: string; count: number }>;
  };
  recentOrders: AffiliateOrderRow[];
  preview?: boolean;
  note?: string;
}

export interface AffiliateOrdersData {
  preview?: boolean;
  note?: string;
  orders: AffiliateOrderRow[];
  summary: {
    total: number;
    open: number;
    delivered: number;
    revenue: number;
    commission: number;
  };
}

export interface AffiliateRevenueData {
  preview?: boolean;
  note?: string;
  kpis: {
    monthRevenue: number;
    monthCommission: number;
    pendingPayout: number;
    paidOutYtd: number;
    aov: number;
    conversionRate: number;
    revenueTrend: number;
    commissionTrend: number;
  };
  series30: AffiliateChartPoint[];
  series12: AffiliateChartPoint[];
  byProduct: AffiliateProductPerf[];
  payoutMethod: string;
  payoutEmail: string;
}

export async function fetchAffiliateDashboard() {
  return apiRequest<{ success: boolean; data: AffiliateDashboardData }>(
    '/api/v1/affiliate-portal/dashboard'
  );
}

export async function fetchAffiliateFees() {
  return apiRequest<{ success: boolean; data: { setupFee: number; monthlyFee: number } }>(
    '/api/v1/affiliate-portal/fees'
  );
}

export async function fetchMyAffiliate() {
  return apiRequest<{ success: boolean; data: Partner }>('/api/v1/affiliate-portal/me');
}

export async function fetchAffiliateOrders(params?: { status?: string; q?: string }) {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs}` : '';
  return apiRequest<{ success: boolean; data: AffiliateOrdersData }>(
    `/api/v1/affiliate-portal/orders${suffix}`
  );
}

export async function fetchAffiliateRevenue() {
  return apiRequest<{ success: boolean; data: AffiliateRevenueData }>(
    '/api/v1/affiliate-portal/revenue'
  );
}

export async function updateMyStorefront(
  payload: Partial<{
    brandName: string;
    tagline: string | null;
    logoUrl: string | null;
    faviconUrl: string | null;
    primaryColor: string;
    accentColor: string;
    supportEmail: string | null;
    customDomain: string | null;
    isPublished: boolean;
    metaTitle: string | null;
    metaDescription: string | null;
  }>
) {
  return apiRequest<{ success: boolean; data: Partner }>('/api/v1/affiliate-portal/storefront', {
    method: 'PATCH',
    body: payload,
  });
}

export async function updateMyPrices(
  prices: Array<{ productId: string; customPrice: number | null }>
) {
  return apiRequest<{ success: boolean; data: Partner }>('/api/v1/affiliate-portal/prices', {
    method: 'PATCH',
    body: { prices },
  });
}

export async function uploadMyLogo(file: File) {
  const token = getAuthToken();
  const base = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
  const body = new FormData();
  body.append('file', file);
  const res = await fetch(`${base}/api/v1/affiliate-portal/logo`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body,
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(res.status, payload?.message || 'Logo upload failed', payload);
  }
  return payload as { success: boolean; data: Partner };
}

export async function updateMySettings(
  payload: Partial<{
    contactName: string;
    phone: string | null;
    city: string | null;
    state: string | null;
    legalName: string;
    billingEmail: string | null;
    payoutMethod: 'ach' | 'paypal' | 'wire' | 'check';
    payoutEmail: string | null;
    bankName: string | null;
    accountLast4: string | null;
  }>
) {
  return apiRequest<{ success: boolean; data: Partner }>('/api/v1/affiliate-portal/settings', {
    method: 'PATCH',
    body: payload,
  });
}
