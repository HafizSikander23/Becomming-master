import { apiRequest, setAuthToken } from './client';
import type { ApiAuthUser } from './auth';

export interface PatientSignupContext {
  source: 'landing' | 'storefront';
  store: string | null;
  brandName: string;
  affiliateId: string | null;
}

export interface PatientSignupResult {
  token: string;
  user: ApiAuthUser;
  attribution: PatientSignupContext;
}

export async function fetchPatientSignupContext(params: { store?: string; host?: string }) {
  const qs = new URLSearchParams();
  if (params.store) qs.set('store', params.store);
  if (params.host) qs.set('host', params.host);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<{ success: boolean; data: PatientSignupContext }>(
    `/api/v1/patient-signup/context${suffix}`,
    { auth: false }
  );
}

export async function submitPatientSignup(payload: {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
  store?: string;
  host?: string;
}) {
  const data = await apiRequest<{ success: boolean; data: PatientSignupResult }>(
    '/api/v1/patient-signup',
    {
      method: 'POST',
      body: payload,
      auth: false,
    }
  );
  setAuthToken(data.data.token);
  return data;
}
