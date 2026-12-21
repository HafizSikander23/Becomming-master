import { apiRequest, setAuthToken } from './client';
import type { RoleId } from '../types';

export interface ApiAuthUser {
  id: string;
  email: string;
  fullName: string;
  status: string;
  roleCode: string;
  roleLabel: string;
  portal: string;
  permissions: string[];
}

interface LoginResponse {
  success: boolean;
  token: string;
  user: ApiAuthUser;
}

interface MeResponse {
  success: boolean;
  user: ApiAuthUser;
}

const KNOWN_ROLES: RoleId[] = [
  'super_admin',
  'ops_admin',
  'support_agent',
  'pharmacy_manager',
  'affiliate',
  'patient',
];

export function mapApiRole(roleCode: string): RoleId {
  if (KNOWN_ROLES.includes(roleCode as RoleId)) return roleCode as RoleId;
  return 'support_agent';
}

export async function loginRequest(email: string, password: string) {
  const data = await apiRequest<LoginResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  setAuthToken(data.token);
  return data;
}

export async function meRequest() {
  return apiRequest<MeResponse>('/api/v1/auth/me');
}

export async function changePasswordRequest(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return apiRequest<{ success: boolean; data: { changed: boolean } }>('/api/v1/auth/change-password', {
    method: 'POST',
    body: payload,
  });
}

export function logoutRequest() {
  setAuthToken(null);
}
