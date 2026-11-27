import { create } from 'zustand';
import {
  DEFAULT_PERMISSIONS,
  DEMO_USERS,
  INITIAL_ALERTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_LEADS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PATIENTS,
  INITIAL_PHARMACIES,
  INITIAL_ROUTING_RULES,
  INITIAL_SETTINGS,
  INITIAL_TREATMENTS,
} from '../data/mockData';
import type {
  AlertStatus,
  AuditLogEntry,
  Lead,
  LeadStage,
  ModuleKey,
  NotificationItem,
  OperationalAlert,
  Order,
  OrderStatus,
  Patient,
  PatientStatus,
  PermissionAction,
  Pharmacy,
  PlatformSettings,
  RoleId,
  RolePermissionMatrix,
  RoutingRule,
  ToastMessage,
  Treatment,
  UserAccount,
} from '../types';
import { getInitials } from '../utils/format';

interface AppState {
  // Theme & Layout
  theme: 'dark' | 'light';
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;

  // Auth & RBAC
  currentUser: UserAccount | null;
  permissions: RolePermissionMatrix;
  login: (email: string, password: string, remember?: boolean) => { ok: boolean; error?: string };
  loginAsRole: (role: RoleId) => void;
  logout: () => void;
  switchRole: (role: RoleId) => void;
  updatePermission: (role: RoleId, module: ModuleKey, action: PermissionAction, value: boolean) => void;
  can: (module: ModuleKey, action: PermissionAction) => boolean;

  // Core Entities
  patients: Patient[];
  leads: Lead[];
  treatments: Treatment[];
  pharmacies: Pharmacy[];
  routingRules: RoutingRule[];
  orders: Order[];
  alerts: OperationalAlert[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  settings: PlatformSettings;
  toasts: ToastMessage[];

  // Toast Actions
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Audit helper
  logAudit: (action: string, module: string, target: string) => void;

  // Patient CRUD
  addPatient: (patient: Omit<Patient, 'id' | 'notes' | 'activity' | 'joinedDate' | 'lastOrderDate' | 'lifetimeValue'>) => Patient;
  updatePatient: (id: string, updates: Partial<Patient>) => void;
  deletePatient: (id: string) => void;
  bulkUpdatePatientsStatus: (ids: string[], status: PatientStatus) => void;
  addPatientNote: (patientId: string, content: string) => void;

  // Lead CRUD
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'daysInStage' | 'notes' | 'activity'>) => Lead;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  moveLeadStage: (id: string, stage: LeadStage) => void;
  deleteLead: (id: string) => void;
  addLeadNote: (leadId: string, content: string) => void;
  convertLeadToPatient: (leadId: string) => Patient | null;

  // Treatment CRUD
  addTreatment: (treatment: Omit<Treatment, 'id' | 'activePatientCount' | 'monthlyRevenue'>) => Treatment;
  updateTreatment: (id: string, updates: Partial<Treatment>) => void;
  toggleTreatmentActive: (id: string) => void;
  deleteTreatment: (id: string) => void;
  importTreatments: (rows: Array<{ name: string; category: Treatment['category']; monthlyPrice: number; quarterlyPrice: number; medicationName: string; medicationCost: number }>) => void;

  // Pharmacy & Routing CRUD
  addPharmacy: (pharmacy: Omit<Pharmacy, 'id' | 'ordersHandled' | 'avgFulfillmentHours' | 'onTimeRate' | 'errorRate' | 'monthlyTrend'>) => Pharmacy;
  updatePharmacy: (id: string, updates: Partial<Pharmacy>) => void;
  deletePharmacy: (id: string) => void;
  togglePharmacyState: (pharmacyId: string, stateCode: string) => void;
  addRoutingRule: (rule: Omit<RoutingRule, 'id' | 'priority'>) => void;
  updateRoutingRule: (id: string, updates: Partial<RoutingRule>) => void;
  deleteRoutingRule: (id: string) => void;
  reorderRoutingRule: (id: string, direction: 'up' | 'down') => void;

  // Order CRUD
  addOrder: (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'notes' | 'history'>) => Order;
  updateOrderStatus: (id: string, status: OrderStatus, note?: string) => void;
  addOrderNote: (orderId: string, content: string) => void;

  // Command Center & Notifications
  pushLiveAlert: (alert: Omit<OperationalAlert, 'id' | 'timestamp' | 'status'>) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings
  updateSettings: (updates: Partial<PlatformSettings>) => void;
  toggleIntegration: (integrationId: string) => void;
}

const getSavedTheme = (): 'dark' | 'light' => {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('becoming_theme');
  return saved === 'light' ? 'light' : 'dark';
};

const getSavedSidebar = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem('becoming_sidebar_collapsed') === 'true';
};

const getSavedUser = (): UserAccount | null => {
  if (typeof window === 'undefined') return DEMO_USERS[0];
  const saved = window.localStorage.getItem('becoming_user_role');
  if (saved === 'LOGGED_OUT') return null;
  const found = DEMO_USERS.find((u) => u.role === saved);
  return found ?? DEMO_USERS[0];
};

const applyThemeToDom = (theme: 'dark' | 'light') => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  window.localStorage.setItem('becoming_theme', theme);
};

const initialTheme = getSavedTheme();
applyThemeToDom(initialTheme);

export const useAppStore = create<AppState>((set, get) => ({
  theme: initialTheme,
  sidebarCollapsed: getSavedSidebar(),
  commandPaletteOpen: false,

  setTheme: (theme) => {
    applyThemeToDom(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyThemeToDom(next);
    set({ theme: next });
  },
  setSidebarCollapsed: (collapsed) => {
    window.localStorage.setItem('becoming_sidebar_collapsed', String(collapsed));
    set({ sidebarCollapsed: collapsed });
  },
  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    window.localStorage.setItem('becoming_sidebar_collapsed', String(next));
    set({ sidebarCollapsed: next });
  },
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  // Auth & RBAC
  currentUser: getSavedUser(),
  permissions: DEFAULT_PERMISSIONS,

  login: (email, password) => {
    if (!email.includes('@') || password.length < 4) {
      return { ok: false, error: 'Please enter a valid BECOMING work email and password.' };
    }
    const matched =
      DEMO_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase()) ?? {
        ...DEMO_USERS[0],
        email: email.trim(),
      };
    window.localStorage.setItem('becoming_user_role', matched.role);
    set({ currentUser: matched });
    get().logAudit('Signed In', 'Authentication', matched.email);
    get().addToast({
      title: `Welcome back, ${matched.name.split(' ')[0]}`,
      description: `Signed in as ${matched.roleLabel}`,
      variant: 'success',
    });
    return { ok: true };
  },

  loginAsRole: (role) => {
    const user = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
    window.localStorage.setItem('becoming_user_role', user.role);
    set({ currentUser: user });
    get().logAudit('Demo Role Login', 'Authentication', user.roleLabel);
    get().addToast({
      title: `Signed in as ${user.roleLabel}`,
      description: `${user.name} · ${user.title}`,
      variant: 'info',
    });
  },

  logout: () => {
    const user = get().currentUser;
    if (user) {
      get().logAudit('Signed Out', 'Authentication', user.email);
    }
    window.localStorage.setItem('becoming_user_role', 'LOGGED_OUT');
    set({ currentUser: null });
    get().addToast({
      title: 'Signed out safely',
      description: 'Your session has been closed.',
      variant: 'info',
    });
  },

  switchRole: (role) => {
    const user = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
    window.localStorage.setItem('becoming_user_role', user.role);
    set({ currentUser: user });
    get().addToast({
      title: `Switched role to ${user.roleLabel}`,
      description: `UI permissions updated for ${user.name}`,
      variant: 'info',
    });
  },

  updatePermission: (role, module, action, value) => {
    set((state) => ({
      permissions: {
        ...state.permissions,
        [role]: {
          ...state.permissions[role],
          [module]: {
            ...state.permissions[role][module],
            [action]: value,
          },
        },
      },
    }));
  },

  can: (module, action) => {
    const { currentUser, permissions } = get();
    if (!currentUser) return false;
    return Boolean(permissions[currentUser.role]?.[module]?.[action]);
  },

  // Initial Data
  patients: INITIAL_PATIENTS,
  leads: INITIAL_LEADS,
  treatments: INITIAL_TREATMENTS,
  pharmacies: INITIAL_PHARMACIES,
  routingRules: INITIAL_ROUTING_RULES,
  orders: INITIAL_ORDERS,
  alerts: INITIAL_ALERTS,
  notifications: INITIAL_NOTIFICATIONS,
  auditLogs: INITIAL_AUDIT_LOGS,
  settings: INITIAL_SETTINGS,
  toasts: [],

  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, toast.variant === 'sparkle' ? 5000 : 3800);
  },

  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  logAudit: (action, module, target) => {
    const user = get().currentUser;
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      actorName: user?.name ?? 'System',
      actorRole: user?.roleLabel ?? 'Automated',
      action,
      module,
      target,
      timestamp: new Date().toISOString(),
      ipAddress: '198.51.100.42',
    };
    set((state) => ({ auditLogs: [entry, ...state.auditLogs] }));
  },

  // Patients
  addPatient: (data) => {
    const num = 10435 + get().patients.length;
    const now = new Date().toISOString();
    const newPatient: Patient = {
      ...data,
      id: `PT-${num}`,
      joinedDate: now.slice(0, 10),
      lastOrderDate: '—',
      lifetimeValue: 0,
      notes: [],
      activity: [
        {
          id: `act-${Date.now()}`,
          type: 'status',
          title: 'Patient Profile Created',
          description: `Enrolled via ${data.channel} into ${data.assignedTreatmentName}`,
          timestamp: now,
          actor: get().currentUser?.name ?? 'Admin',
        },
      ],
    };
    set((state) => ({ patients: [newPatient, ...state.patients] }));
    get().logAudit('Created Patient', 'Patients', `${newPatient.id} (${newPatient.firstName} ${newPatient.lastName})`);
    get().addToast({
      title: 'Patient Added',
      description: `${newPatient.firstName} ${newPatient.lastName} has been enrolled.`,
      variant: 'success',
    });
    return newPatient;
  },

  updatePatient: (id, updates) => {
    const actor = get().currentUser?.name ?? 'Admin';
    set((state) => ({
      patients: state.patients.map((p) => {
        if (p.id !== id) return p;
        const statusChanged = updates.status && updates.status !== p.status;
        const nextActivity = statusChanged
          ? [
              {
                id: `act-${Date.now()}`,
                type: 'status' as const,
                title: `Status changed to ${updates.status}`,
                description: `Updated from ${p.status} to ${updates.status}`,
                timestamp: new Date().toISOString(),
                actor,
              },
              ...p.activity,
            ]
          : p.activity;
        return { ...p, ...updates, activity: nextActivity };
      }),
    }));
    get().logAudit('Updated Patient', 'Patients', id);
    get().addToast({
      title: 'Patient Updated',
      description: `Changes saved for ${id}.`,
      variant: 'success',
    });
  },

  deletePatient: (id) => {
    const target = get().patients.find((p) => p.id === id);
    set((state) => ({ patients: state.patients.filter((p) => p.id !== id) }));
    get().logAudit('Deleted Patient', 'Patients', target ? `${target.firstName} ${target.lastName}` : id);
    get().addToast({
      title: 'Patient Removed',
      description: `Record ${id} has been permanently deleted.`,
      variant: 'warning',
    });
  },

  bulkUpdatePatientsStatus: (ids, status) => {
    set((state) => ({
      patients: state.patients.map((p) => (ids.includes(p.id) ? { ...p, status } : p)),
    }));
    get().logAudit(`Bulk Status -> ${status}`, 'Patients', `${ids.length} patients`);
    get().addToast({
      title: 'Bulk Action Applied',
      description: `Updated ${ids.length} patient records to ${status}.`,
      variant: 'success',
    });
  },

  addPatientNote: (patientId, content) => {
    const author = get().currentUser?.name ?? 'Admin';
    const now = new Date().toISOString();
    set((state) => ({
      patients: state.patients.map((p) =>
        p.id === patientId
          ? {
              ...p,
              notes: [{ id: `pn-${Date.now()}`, author, content, createdAt: now }, ...p.notes],
              activity: [
                {
                  id: `act-${Date.now()}`,
                  type: 'note',
                  title: 'Clinical / Care Note Added',
                  description: content.slice(0, 90),
                  timestamp: now,
                  actor: author,
                },
                ...p.activity,
              ],
            }
          : p
      ),
    }));
    get().addToast({ title: 'Note Added', variant: 'success' });
  },

  // Leads
  addLead: (data) => {
    const num = 412 + get().leads.length;
    const now = new Date().toISOString();
    const newLead: Lead = {
      ...data,
      id: `LD-${num}`,
      createdAt: now,
      daysInStage: 0,
      notes: [],
      activity: [
        {
          id: `la-${Date.now()}`,
          type: 'lead',
          title: 'Lead Created',
          description: `Captured via ${data.source} (${data.interestedTreatmentName})`,
          timestamp: now,
          actor: get().currentUser?.name ?? 'Admin',
        },
      ],
    };
    set((state) => ({ leads: [newLead, ...state.leads] }));
    get().logAudit('Created Lead', 'Leads', `${newLead.id} (${newLead.name})`);
    get().addToast({
      title: 'Lead Created',
      description: `${newLead.name} added to ${newLead.stage}.`,
      variant: 'success',
    });
    return newLead;
  },

  updateLead: (id, updates) => {
    set((state) => ({
      leads: state.leads.map((l) => (l.id === id ? { ...l, ...updates } : l)),
    }));
    get().logAudit('Updated Lead', 'Leads', id);
    get().addToast({ title: 'Lead Updated', variant: 'success' });
  },

  moveLeadStage: (id, stage) => {
    const actor = get().currentUser?.name ?? 'Admin';
    const lead = get().leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    set((state) => ({
      leads: state.leads.map((l) =>
        l.id === id
          ? {
              ...l,
              stage,
              daysInStage: 0,
              activity: [
                {
                  id: `la-${Date.now()}`,
                  type: 'lead',
                  title: `Moved to ${stage}`,
                  description: `Transitioned from ${l.stage}`,
                  timestamp: new Date().toISOString(),
                  actor,
                },
                ...l.activity,
              ],
            }
          : l
      ),
    }));
    get().logAudit(`Moved Lead to ${stage}`, 'Leads', lead.name);
    get().addToast({
      title: `${lead.name} → ${stage}`,
      description: 'Pipeline stage updated.',
      variant: 'info',
    });
  },

  deleteLead: (id) => {
    const lead = get().leads.find((l) => l.id === id);
    set((state) => ({ leads: state.leads.filter((l) => l.id !== id) }));
    get().logAudit('Deleted Lead', 'Leads', lead?.name ?? id);
    get().addToast({ title: 'Lead Removed', variant: 'warning' });
  },

  addLeadNote: (leadId, content) => {
    const author = get().currentUser?.name ?? 'Admin';
    const now = new Date().toISOString();
    set((state) => ({
      leads: state.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              notes: [{ id: `ln-${Date.now()}`, author, content, createdAt: now }, ...l.notes],
              activity: [
                {
                  id: `la-${Date.now()}`,
                  type: 'note',
                  title: 'Note Added',
                  description: content.slice(0, 90),
                  timestamp: now,
                  actor: author,
                },
                ...l.activity,
              ],
            }
          : l
      ),
    }));
    get().addToast({ title: 'Lead Note Saved', variant: 'success' });
  },

  convertLeadToPatient: (leadId) => {
    const lead = get().leads.find((l) => l.id === leadId);
    if (!lead) return null;
    const [firstName, ...rest] = lead.name.trim().split(/\s+/);
    const lastName = rest.join(' ') || 'Member';
    const num = 10435 + get().patients.length;
    const now = new Date().toISOString();

    const createdPatient: Patient = {
      id: `PT-${num}`,
      firstName,
      lastName,
      email: lead.email,
      phone: lead.phone,
      dob: '1986-06-15',
      gender: 'Not specified',
      address: 'Pending Verification',
      city: '—',
      state: lead.state,
      zip: '—',
      status: 'Active',
      channel: lead.source === 'Partner' ? 'B2B Partner' : 'B2C Direct',
      assignedTreatmentId: lead.interestedTreatmentId,
      assignedTreatmentName: lead.interestedTreatmentName,
      joinedDate: now.slice(0, 10),
      lastOrderDate: '—',
      lifetimeValue: lead.estimatedValue,
      notes: [...lead.notes],
      activity: [
        {
          id: `act-${Date.now()}`,
          type: 'lead',
          title: 'Converted from Lead Pipeline',
          description: `Converted from ${lead.id} (${lead.source})`,
          timestamp: now,
          actor: get().currentUser?.name ?? 'Admin',
        },
      ],
    };

    set((state) => ({
      patients: [createdPatient, ...state.patients],
      leads: state.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stage: 'Converted',
              daysInStage: 0,
              activity: [
                {
                  id: `la-${Date.now()}`,
                  type: 'lead',
                  title: 'Converted to Patient',
                  description: `Created patient record ${createdPatient.id}`,
                  timestamp: now,
                  actor: get().currentUser?.name ?? 'Admin',
                },
                ...l.activity,
              ],
            }
          : l
      ),
    }));

    get().logAudit('Converted Lead to Patient', 'Leads', `${lead.name} -> ${createdPatient.id}`);
    get().addToast({
      title: `Converted to Patient!`,
      description: `${lead.name} is now active patient ${createdPatient.id}.`,
      variant: 'sparkle',
    });
    return createdPatient;
  },

  // Treatments
  addTreatment: (data) => {
    const newTreatment: Treatment = {
      ...data,
      id: `tr-${Date.now()}`,
      activePatientCount: 0,
      monthlyRevenue: 0,
    };
    set((state) => ({ treatments: [newTreatment, ...state.treatments] }));
    get().logAudit('Created Treatment', 'Treatments', newTreatment.name);
    get().addToast({
      title: 'Treatment Created',
      description: `${newTreatment.name} added to catalog.`,
      variant: 'success',
    });
    return newTreatment;
  },

  updateTreatment: (id, updates) => {
    set((state) => ({
      treatments: state.treatments.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
    get().logAudit('Updated Treatment', 'Treatments', updates.name ?? id);
    get().addToast({
      title: 'Treatment Saved',
      description: 'Formulation, pricing, and coverage updated.',
      variant: 'success',
    });
  },

  toggleTreatmentActive: (id) => {
    const tr = get().treatments.find((t) => t.id === id);
    if (!tr) return;
    set((state) => ({
      treatments: state.treatments.map((t) => (t.id === id ? { ...t, active: !t.active } : t)),
    }));
    get().logAudit(tr.active ? 'Paused Treatment' : 'Activated Treatment', 'Treatments', tr.name);
    get().addToast({
      title: tr.active ? 'Treatment Paused' : 'Treatment Activated',
      description: tr.name,
      variant: 'info',
    });
  },

  deleteTreatment: (id) => {
    const tr = get().treatments.find((t) => t.id === id);
    set((state) => ({ treatments: state.treatments.filter((t) => t.id !== id) }));
    get().logAudit('Deleted Treatment', 'Treatments', tr?.name ?? id);
    get().addToast({ title: 'Treatment Deleted', variant: 'warning' });
  },

  importTreatments: (rows) => {
    const created: Treatment[] = rows.map((row, idx) => ({
      id: `tr-imp-${Date.now()}-${idx}`,
      name: row.name,
      slug: row.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: row.category,
      description: `Imported clinical protocol for ${row.name} (${row.medicationName}).`,
      active: true,
      medications: [
        {
          id: `med-imp-${Date.now()}-${idx}`,
          name: row.medicationName,
          dosage: 'As directed',
          form: 'Oral Capsule',
          strength: 'Standard',
          medicationCost: row.medicationCost,
        },
      ],
      variants: [
        {
          id: `var-imp-${idx}`,
          label: 'Standard Clinical Tier',
          dosageTier: 'Tier 1',
          priceDelta: 0,
          sku: `BCM-IMP-${100 + idx}`,
        },
      ],
      monthlyPrice: row.monthlyPrice,
      quarterlyPrice: row.quarterlyPrice,
      consultationCost: 35,
      partnerPrice: Math.round(row.monthlyPrice * 0.78),
      markupType: 'percentage',
      markupValue: 95,
      assignedPharmacyIds: ['ph-1'],
      availableStates: ['CA', 'TX', 'FL', 'NY', 'IL', 'CO', 'AZ', 'WA', 'MA', 'GA'],
      activePatientCount: 0,
      monthlyRevenue: 0,
    }));
    set((state) => ({ treatments: [...created, ...state.treatments] }));
    get().logAudit('CSV Imported Treatments', 'Treatments', `${created.length} protocols`);
    get().addToast({
      title: `Imported ${created.length} Treatments`,
      description: 'New clinical protocols are ready in the catalog.',
      variant: 'success',
    });
  },

  // Pharmacies & Routing
  addPharmacy: (data) => {
    const newPh: Pharmacy = {
      ...data,
      id: `ph-${Date.now()}`,
      ordersHandled: 0,
      avgFulfillmentHours: 18.0,
      onTimeRate: 97.0,
      errorRate: 0.4,
      monthlyTrend: [
        { month: 'Jun', orders: 0, avgHours: 0 },
        { month: 'Jul', orders: 0, avgHours: 0 },
        { month: 'Aug', orders: 0, avgHours: 0 },
        { month: 'Sep', orders: 0, avgHours: 0 },
        { month: 'Oct', orders: 0, avgHours: 0 },
        { month: 'Nov', orders: 0, avgHours: 18.0 },
      ],
    };
    set((state) => ({ pharmacies: [newPh, ...state.pharmacies] }));
    get().logAudit('Added Pharmacy', 'Pharmacies', newPh.name);
    get().addToast({
      title: 'Pharmacy Partner Added',
      description: `${newPh.name} (${newPh.code}) created.`,
      variant: 'success',
    });
    return newPh;
  },

  updatePharmacy: (id, updates) => {
    set((state) => ({
      pharmacies: state.pharmacies.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
    get().logAudit('Updated Pharmacy', 'Pharmacies', updates.name ?? id);
    get().addToast({ title: 'Pharmacy Updated', variant: 'success' });
  },

  deletePharmacy: (id) => {
    const ph = get().pharmacies.find((p) => p.id === id);
    set((state) => ({ pharmacies: state.pharmacies.filter((p) => p.id !== id) }));
    get().logAudit('Removed Pharmacy', 'Pharmacies', ph?.name ?? id);
    get().addToast({ title: 'Pharmacy Removed', variant: 'warning' });
  },

  togglePharmacyState: (pharmacyId, stateCode) => {
    set((state) => ({
      pharmacies: state.pharmacies.map((p) => {
        if (p.id !== pharmacyId) return p;
        const has = p.licensedStates.includes(stateCode);
        return {
          ...p,
          licensedStates: has
            ? p.licensedStates.filter((s) => s !== stateCode)
            : [...p.licensedStates, stateCode],
        };
      }),
    }));
  },

  addRoutingRule: (rule) => {
    const nextPriority = get().routingRules.length + 1;
    const newRule: RoutingRule = {
      ...rule,
      id: `rr-${Date.now()}`,
      priority: nextPriority,
    };
    set((state) => ({ routingRules: [...state.routingRules, newRule] }));
    get().logAudit('Created Routing Rule', 'Pharmacies', newRule.name);
    get().addToast({ title: 'Routing Rule Added', variant: 'success' });
  },

  updateRoutingRule: (id, updates) => {
    set((state) => ({
      routingRules: state.routingRules.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    get().addToast({ title: 'Routing Rule Updated', variant: 'success' });
  },

  deleteRoutingRule: (id) => {
    set((state) => ({
      routingRules: state.routingRules
        .filter((r) => r.id !== id)
        .map((r, idx) => ({ ...r, priority: idx + 1 })),
    }));
    get().addToast({ title: 'Routing Rule Removed', variant: 'warning' });
  },

  reorderRoutingRule: (id, direction) => {
    const rules = [...get().routingRules].sort((a, b) => a.priority - b.priority);
    const idx = rules.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= rules.length) return;
    const temp = rules[idx];
    rules[idx] = rules[swapIdx];
    rules[swapIdx] = temp;
    set({ routingRules: rules.map((r, i) => ({ ...r, priority: i + 1 })) });
    get().addToast({ title: 'Routing Priority Updated', variant: 'info' });
  },

  // Orders
  addOrder: (data) => {
    const num = 8951 + get().orders.length;
    const now = new Date().toISOString();
    const newOrder: Order = {
      ...data,
      id: `ORD-${num}`,
      createdAt: now,
      updatedAt: now,
      notes: [],
      history: [
        {
          status: data.status,
          timestamp: now,
          actor: get().currentUser?.name ?? 'Admin',
          note: 'Order created via Master Admin Portal',
        },
      ],
    };
    set((state) => ({
      orders: [newOrder, ...state.orders],
      patients: state.patients.map((p) =>
        p.id === data.patientId
          ? {
              ...p,
              lastOrderDate: now.slice(0, 10),
              lifetimeValue: p.lifetimeValue + data.amount,
            }
          : p
      ),
    }));
    get().logAudit('Created Order', 'Orders', `${newOrder.id} (${newOrder.patientName})`);
    get().addToast({
      title: `Order ${newOrder.id} Created`,
      description: `${newOrder.treatmentName} routed to ${newOrder.pharmacyName}.`,
      variant: 'success',
    });
    return newOrder;
  },

  updateOrderStatus: (id, status, note) => {
    const actor = get().currentUser?.name ?? 'Admin';
    const now = new Date().toISOString();
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              updatedAt: now,
              trackingNumber:
                status === 'Shipped' && !o.trackingNumber
                  ? `1Z999AA${Math.floor(10000000000 + Math.random() * 89999999999)}`
                  : o.trackingNumber,
              history: [...o.history, { status, timestamp: now, actor, note }],
            }
          : o
      ),
    }));
    get().logAudit(`Order Status -> ${status}`, 'Orders', id);
    get().addToast({
      title: `Order ${id} → ${status}`,
      description: note || 'Fulfillment timeline updated.',
      variant: status === 'Cancelled' || status === 'Refunded' ? 'warning' : 'success',
    });
  },

  addOrderNote: (orderId, content) => {
    const author = get().currentUser?.name ?? 'Admin';
    const now = new Date().toISOString();
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? { ...o, notes: [{ id: `on-${Date.now()}`, author, content, createdAt: now }, ...o.notes] }
          : o
      ),
    }));
    get().addToast({ title: 'Order Note Saved', variant: 'success' });
  },

  // Command Center & Notifications
  pushLiveAlert: (alert) => {
    const now = new Date().toISOString();
    const newAlert: OperationalAlert = {
      ...alert,
      id: `alt-${Date.now()}`,
      timestamp: now,
      status: 'open',
    };
    const newNotif: NotificationItem = {
      id: `nt-${Date.now()}`,
      title: alert.title,
      message: alert.description,
      timestamp: now,
      read: false,
      severity: alert.severity,
      link: alert.targetPath ?? '/command-center',
    };
    set((state) => ({
      alerts: [newAlert, ...state.alerts].slice(0, 30),
      notifications: [newNotif, ...state.notifications].slice(0, 20),
    }));
  },

  updateAlertStatus: (id, status) => {
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
    get().logAudit(`Alert ${status}`, 'Command Center', id);
    get().addToast({
      title: status === 'acknowledged' ? 'Alert Acknowledged' : 'Alert Resolved',
      variant: 'success',
    });
  },

  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
    get().addToast({ title: 'All notifications marked as read', variant: 'info' });
  },

  // Settings
  updateSettings: (updates) => {
    set((state) => ({
      settings: { ...state.settings, ...updates },
    }));
    get().logAudit('Updated Platform Settings', 'Settings', 'Global Configuration');
    get().addToast({
      title: 'Settings Saved',
      description: 'Your platform configuration changes are now live.',
      variant: 'success',
    });
  },

  toggleIntegration: (integrationId) => {
    const target = get().settings.integrations.find((i) => i.id === integrationId);
    if (!target) return;
    const nextConnected = !target.connected;
    set((state) => ({
      settings: {
        ...state.settings,
        integrations: state.settings.integrations.map((i) =>
          i.id === integrationId
            ? {
                ...i,
                connected: nextConnected,
                lastSynced: nextConnected ? new Date().toISOString() : 'Disconnected',
              }
            : i
        ),
      },
    }));
    get().logAudit(nextConnected ? 'Connected Integration' : 'Disconnected Integration', 'Settings', target.name);
    get().addToast({
      title: nextConnected ? `${target.name} Connected` : `${target.name} Disconnected`,
      variant: nextConnected ? 'success' : 'warning',
    });
  },
}));

export function getOwnerInitials(name: string): string {
  return getInitials(name);
}
