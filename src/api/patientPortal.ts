import { apiRequest } from './client';

export interface PatientProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  shippingAddress: string;
  shippingApt: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;
  signupSource?: 'landing' | 'storefront';
  signupAffiliateId?: string | null;
  signupStore?: string;
}

export interface PatientCatalogItem {
  productId: string;
  name: string;
  category: string;
  imageUrl: string;
  pharmacyName: string;
  monthlyPrice: number;
  attributed: boolean;
}

export interface PatientOrderItem {
  productId: string;
  name: string;
  category: string;
  plan: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl: string;
}

export interface PatientOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  paidAt: string | null;
  status: string;
  paymentStatus: string;
  amount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  productName: string;
  pharmacyName: string;
  affiliateName: string;
  billingCycle: string;
  items: PatientOrderItem[];
  shippingAddress?: {
    address: string;
    apt: string | null;
    city: string;
    state: string;
    zip: string;
  };
  paypalOrderId?: string | null;
  paypalCaptureId?: string | null;
}

export interface PatientProduct {
  productId: string;
  name: string;
  category: string;
  imageUrl: string;
  pharmacyName: string;
  plan: string;
  quantity: number;
  lastPrice: number;
  lastOrderAt: string;
  lastStatus: string;
  orders: number;
}

export interface PatientTransaction {
  id: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  status: string;
  method: string;
  description: string;
  createdAt: string;
}

export interface PatientDashboardData {
  profile: PatientProfile;
  stats: {
    orders: number;
    openOrders: number;
    products: number;
    totalSpent: number;
    lastOrderAt: string | null;
  };
  recentOrders: PatientOrder[];
  recentTransactions: Array<{
    id: string;
    orderNumber: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
}

export function fetchPatientDashboard() {
  return apiRequest<{ success: boolean; data: PatientDashboardData }>('/api/v1/patient-portal/dashboard');
}

export function fetchPatientProfile() {
  return apiRequest<{ success: boolean; data: PatientProfile }>('/api/v1/patient-portal/me');
}

export function fetchPatientProducts() {
  return apiRequest<{ success: boolean; data: PatientProduct[] }>('/api/v1/patient-portal/products');
}

export function fetchPatientCatalog() {
  return apiRequest<{ success: boolean; data: PatientCatalogItem[] }>('/api/v1/patient-portal/catalog');
}

export function fetchPatientOrders(params?: { status?: string; q?: string }) {
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.q) qs.set('q', params.q);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<{
    success: boolean;
    data: { orders: PatientOrder[]; summary: { total: number; open: number; paid: number } };
  }>(`/api/v1/patient-portal/orders${suffix}`);
}

export function fetchPatientOrder(id: string) {
  return apiRequest<{ success: boolean; data: PatientOrder }>(
    `/api/v1/patient-portal/orders/${encodeURIComponent(id)}`
  );
}

export function fetchPatientTransactions() {
  return apiRequest<{
    success: boolean;
    data: {
      transactions: PatientTransaction[];
      summary: { total: number; succeeded: number; spent: number };
    };
  }>('/api/v1/patient-portal/transactions');
}

export function updatePatientSettings(payload: Partial<PatientProfile>) {
  return apiRequest<{ success: boolean; data: PatientProfile }>('/api/v1/patient-portal/settings', {
    method: 'PATCH',
    body: payload,
  });
}
