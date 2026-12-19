import { apiRequest } from './client';
import type { DateRangePreset, Order } from '../types';

export interface AdminDashboardData {
  stats: {
    totalPatients: number;
    totalOrders: number;
    activeLeads: number;
    revenue: number;
    conversionRate: number;
    pendingOrders: number;
    patientsTrend: number;
    ordersTrend: number;
    revenueTrend: number;
    leadsTrend: number;
    conversionTrend: number;
    pendingTrend: number;
    patientsSpark: number[];
    ordersSpark: number[];
    revenueSpark: number[];
  };
  series: Array<{ label: string; revenue: number; orders: number; patients: number }>;
  planMix: Array<{ label: string; share: number; color: string }>;
  health: {
    activePlans: number;
    retention: number;
    pendingRebills: number;
    rebillValue: number;
    mrr: number;
  };
  partners: Array<{
    id: string;
    name: string;
    code: string;
    tier: string;
    status: string;
    patientsReferred: number;
    monthlyRevenue: number;
  }>;
  orderStatus: Array<{ name: string; value: number }>;
  topTreatments: Array<{ id: string; name: string; monthlyRevenue: number }>;
  recentOrders: Order[];
  recentActivity: Array<{
    id: string;
    action: string;
    target: string;
    actorName: string;
    timestamp: string;
  }>;
}

export async function fetchAdminDashboard(params: {
  range: DateRangePreset;
  start?: string;
  end?: string;
}) {
  const qs = new URLSearchParams();
  qs.set('range', params.range);
  if (params.start) qs.set('start', params.start);
  if (params.end) qs.set('end', params.end);
  return apiRequest<{ success: boolean; data: AdminDashboardData }>(`/api/v1/dashboard?${qs}`);
}
