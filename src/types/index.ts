export type RoleId =
  | 'super_admin'
  | 'ops_admin'
  | 'support_agent'
  | 'pharmacy_manager'
  | 'affiliate'
  | 'patient';

export type PortalId = 'admin' | 'doctor' | 'patient' | 'affiliate' | 'pharmacy';

export type ModuleKey =
  | 'dashboard'
  | 'command_center'
  | 'patients'
  | 'leads'
  | 'orders'
  | 'treatments'
  | 'pharmacies'
  | 'partners'
  | 'providers'
  | 'messenger'
  | 'payments'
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
  roleCode?: string;
  portal?: PortalId;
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
  shortDescription?: string;
  imageUrl?: string;
  /** Catalog / affiliate storefront base price */
  basePrice?: number;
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
  /** Heroship RXFlow linkage (offerId used on order lines) */
  heroshipOfferId?: string | null;
  heroshipProductId?: string | null;
  heroshipPharmacyId?: string | null;
  heroshipPharmacyName?: string | null;
  heroshipClinicPrice?: number | null;
  heroshipSyncedAt?: string | null;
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
  orderNumber?: string;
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
  affiliateId?: string;
  affiliateName?: string;
  customerEmail?: string;
  commission?: number;
  baseAmount?: number;
  items?: Array<{
    productId: string;
    name: string;
    plan: string;
    quantity: number;
    unitPrice: number;
    baseUnitPrice?: number;
    lineTotal: number;
    commission?: number;
  }>;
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

export type PartnerStatus = 'Active' | 'Pending' | 'Paused' | 'Churned';
export type PartnerTier = 'Strategic' | 'Growth' | 'Emerging';

export interface PartnerStorefront {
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

export interface PartnerAccount {
  legalName?: string;
  billingEmail?: string;
  taxIdMasked?: string;
  payoutMethod: 'ach' | 'paypal' | 'wire' | 'check';
  payoutEmail?: string;
  bankName?: string;
  accountLast4?: string;
}

export interface PartnerCommission {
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

/** Product assigned to an affiliate storefront */
export interface PartnerProductAssignment {
  productId: string;
  enabled: boolean;
  /** Affiliate selling price; null means use master basePrice */
  customPrice: number | null;
  productName?: string;
  category?: string;
  basePrice?: number;
  clinicPrice?: number | null;
  pharmacyName?: string | null;
  shortDescription?: string;
}

export interface Partner {
  id: string;
  name: string;
  code: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  status: PartnerStatus;
  tier: PartnerTier;
  patientsReferred: number;
  monthlyRevenue: number;
  contractStart: string;
  lastActivityAt: string;
  notes?: string;
  setupFeePaid?: boolean;
  setupFeeAmount?: number | null;
  /** Affiliate storefront / branding */
  storefront?: PartnerStorefront | null;
  account?: PartnerAccount | null;
  commission?: PartnerCommission;
  /** Enabled product ids (derived) */
  productIds?: string[];
  /** Full assignments including custom sell prices */
  products?: PartnerProductAssignment[];
  domains?: Array<{
    id?: string;
    host: string;
    type: 'subdomain' | 'custom';
    isPrimary?: boolean;
    verified?: boolean;
    sslStatus?: string;
  }>;
}

export type MessengerChannel = 'Support' | 'Clinical' | 'Pharmacy' | 'Partner' | 'Internal';

export interface MessengerMessage {
  id: string;
  sender: string;
  senderRole: string;
  body: string;
  createdAt: string;
  isMine?: boolean;
}

export interface MessengerThread {
  id: string;
  subject: string;
  channel: MessengerChannel;
  participants: string[];
  relatedEntity?: string;
  unread: number;
  updatedAt: string;
  messages: MessengerMessage[];
}

export type PaymentStatus = 'Succeeded' | 'Pending' | 'Failed' | 'Refunded' | 'Disputed';
export type PaymentMethod = 'PayPal' | 'Card' | 'ACH' | 'Wire' | 'Invoice';
export type PaymentKind = 'platform' | 'monthly';

export interface PaymentTransaction {
  id: string;
  kind?: PaymentKind;
  patientName: string;
  orderId?: string;
  orderUuid?: string;
  partnerId?: string;
  partnerName?: string;
  amount: number;
  fee: number;
  net: number;
  currency: 'USD';
  status: PaymentStatus;
  method: PaymentMethod;
  description: string;
  paypalOrderId?: string | null;
  paypalCaptureId?: string | null;
  createdAt: string;
}

export type ProviderStatus = 'Active' | 'Pending' | 'Inactive' | 'Suspended';
export type ProviderSpecialty =
  | 'Weight Care'
  | 'Hormone Therapy'
  | 'Sexual Health'
  | 'Dermatology'
  | 'Hair Restoration'
  | 'Mental Health'
  | 'Primary Care'
  | 'Longevity';

export interface Provider {
  id: string;
  firstName: string;
  lastName: string;
  credentials: string;
  email: string;
  phone: string;
  npi: string;
  specialty: ProviderSpecialty;
  status: ProviderStatus;
  licensedStates: string[];
  consultsCompleted: number;
  avgReviewHours: number;
  joinedDate: string;
  lastActiveAt: string;
  notes?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info' | 'sparkle';
}
