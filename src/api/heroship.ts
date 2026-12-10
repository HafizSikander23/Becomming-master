import { apiRequest } from './client';

export interface HeroshipCatalogSummaryItem {
  offerId: string | null;
  productId?: string | null;
  label: string | null;
  sublabel?: string | null;
  clinicPrice: number | null;
  pharmacyId: string | null;
  pharmacyName: string | null;
  category: string | null;
}

export interface HeroshipSyncResult {
  fetched: number;
  created: number;
  updated: number;
  skipped: number;
  syncedAt: string;
}

export async function fetchHeroshipCatalog() {
  return apiRequest<{
    success: boolean;
    meta: { environment: string; baseUrl: string; source: string };
    summary: { count: number; sample: HeroshipCatalogSummaryItem[] };
    data: unknown;
  }>('/api/v1/heroship/catalog');
}

export async function syncHeroshipCatalog() {
  return apiRequest<{
    success: boolean;
    meta: { environment: string; source: string };
    data: HeroshipSyncResult;
  }>('/api/v1/heroship/sync-catalog', { method: 'POST' });
}
