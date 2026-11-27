export type RoleId = 'super_admin' | 'ops_admin' | 'support_agent' | 'pharmacy_manager';

export type ModuleKey =
  | 'dashboard'
  | 'command_center'
  | 'patients'
  | 'leads'
  | 'orders'
  | 'treatments'
  | 'pharmacies'
  | 'settings';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete';

export type RolePermissionMatrix = Record<
  RoleId,
  Record<ModuleKey, Record<PermissionAction, boolean>>
>;

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  roleLabel: string;
  title: string;
  avatarInitials: string;
  lastLogin: string;
}

export type PatientStatus = 'Active' | 'Pending' | 'Inactive' | 'Flagged';
export type AcquisitionChannel = 'B2C Direct' | 'B2B Partner';

export interface PatientNote {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: 'order' | 'status' | 'note' | 'clinical' | 'lead' | 'pharmacy' | 'system';
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  status: PatientStatus;
  channel: AcquisitionChannel;
  partnerName?: string;
  assignedTreatmentId: string;
  assignedTreatmentName: string;
  joinedDate: string;
  lastOrderDate: string;
  lifetimeValue: number;
  notes: PatientNote[];
  activity: ActivityItem[];
}

export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Consultation Scheduled'
  | 'Converted'
  | 'Lost';

export type LeadSource = 'Website' | 'Referral' | 'Ads' | 'Partner';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  state: string;
  source: LeadSource;
  interestedTreatmentId: string;
  interestedTreatmentName: string;
  stage: LeadStage;
  score: number;
  estimatedValue: number;
  ownerName: string;
  ownerInitials: string;
  daysInStage: number;
  createdAt: string;
  notes: PatientNote[];
  activity: ActivityItem[];
}

export type TreatmentCategory =
  | 'Weight Management'
  | 'Hormone Therapy'
  | 'Dermatology'
  | 'Sexual Wellness'
  | 'Hair Restoration'
  | 'Longevity';

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  form: 'Injectable' | 'Oral Capsule' | 'Topical Cream' | 'Sublingual Troche' | 'Oral Tablet';
  strength: string;
  medicationCost: number;
}

export interface TreatmentVariant {
  id: string;
  label: string;
  dosageTier: string;
  priceDelta: number;
  sku: string;
}

export interface Treatment {
  id: string;
  name: string;
  slug: string;
  category: TreatmentCategory;
  description: string;
  active: boolean;
  medications: Medication[];
  variants: TreatmentVariant[];
  monthlyPrice: number;
  quarterlyPrice: number;
  consultationCost: number;
  partnerPrice: number;
  markupType: 'percentage' | 'fixed';
  markupValue: number;
  assignedPharmacyIds: string[];
  availableStates: string[];
  activePatientCount: number;
  monthlyRevenue: number;
}

export type PharmacyStatus = 'Active' | 'Onboarding' | 'Paused' | 'Low Activity';

export interface Pharmacy {
  id: string;
  name: string;
  code: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: PharmacyStatus;
  licensedStates: string[];
  ordersHandled: number;
  avgFulfillmentHours: number;
  onTimeRate: number;
  errorRate: number;
  monthlyTrend: { month: string; orders: number; avgHours: number }[];
}

export interface RoutingRule {
  id: string;
  name: string;
  priority: number;
  active: boolean;
  conditionState: string; // 'ALL' or 2-letter code
  conditionTreatmentId: string; // 'ALL' or treatmentId
  primaryPharmacyId: string;
  fallbackPharmacyId: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Sent to Pharmacy'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  timestamp: string;
  actor: string;
  note?: string;
}

export interface Order {
  id: string;
  patientId: string;
  patientName: string;
  patientState: string;
  treatmentId: string;
  treatmentName: string;
  variantLabel: string;
  pharmacyId: string;
  pharmacyName: string;
  amount: number;
  consultationFee: number;
  shippingFee: number;
  billingCycle: 'Monthly' | 'Quarterly';
  status: OrderStatus;
  trackingNumber?: string;
  createdAt: string;
  updatedAt: string;
  notes: PatientNote[];
  history: OrderStatusHistoryItem[];
}

export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertStatus = 'open' | 'acknowledged' | 'resolved';

export interface OperationalAlert {
  id: string;
  severity: AlertSeverity;
  category: 'Order' | 'Pharmacy' | 'Lead' | 'System' | 'Clinical';
  title: string;
  description: string;
  timestamp: string;
  status: AlertStatus;
  targetPath?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  severity: AlertSeverity | 'success';
  link?: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  target: string;
  timestamp: string;
  ipAddress: string;
}

export interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  timezone: string;
  currency: 'USD' | 'CAD' | 'EUR';
  customLogoDataUrl: string | null;
  notifications: {
    newOrder: { email: boolean; inApp: boolean };
    routingFailure: { email: boolean; inApp: boolean };
    leadConverted: { email: boolean; inApp: boolean };
    clinicalFlag: { email: boolean; inApp: boolean };
    dailyDigest: { email: boolean; inApp: boolean };
  };
  security: {
    twoFactorEnabled: boolean;
    sessionTimeoutMinutes: number;
    enforceStrongPasswords: boolean;
  };
  integrations: {
    id: string;
    name: string;
    category: string;
    description: string;
    connected: boolean;
    lastSynced: string;
  }[];
}

export type DateRangePreset = 'today' | '7d' | '30d' | 'quarter' | 'custom';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info' | 'sparkle';
}
