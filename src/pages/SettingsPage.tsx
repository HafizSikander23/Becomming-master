import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  FileText,
  Globe,
  Lock,
  Plug,
  Save,
  Shield,
  Upload,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { ModuleKey, PermissionAction, RoleId } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { Toggle } from '../components/ui/Toggle';
import { Badge } from '../components/ui/Badge';
import { SearchInput } from '../components/ui/SearchInput';
import { BrandLogo } from '../components/BrandLogo';
import { formatDateTime } from '../utils/format';
import { Select } from '../components/ui/Select';
import { changePasswordRequest } from '../api/auth';
import { ApiClientError } from '../api/client';
import { fetchAffiliateFees, updateAffiliateFees } from '../api/settings';

const ROLES: { id: RoleId; label: string }[] = [
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'ops_admin', label: 'Operations Admin' },
  { id: 'support_agent', label: 'Support Agent' },
  { id: 'pharmacy_manager', label: 'Pharmacy Manager' },
];

const MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'command_center', label: 'Command Center' },
  { key: 'patients', label: 'Patients' },
  { key: 'leads', label: 'Leads Pipeline' },
  { key: 'orders', label: 'Orders' },
  { key: 'treatments', label: 'Treatments & Meds' },
  { key: 'pharmacies', label: 'Pharmacies' },
  { key: 'partners', label: 'Partners' },
  { key: 'providers', label: 'Providers' },
  { key: 'messenger', label: 'Messenger' },
  { key: 'payments', label: 'Payments' },
  { key: 'settings', label: 'Settings' },
];

const ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete'];

export const SettingsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const settings = useAppStore((s) => s.settings);
  const permissions = useAppStore((s) => s.permissions);
  const auditLogs = useAppStore((s) => s.auditLogs);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const updatePermission = useAppStore((s) => s.updatePermission);
  const toggleIntegration = useAppStore((s) => s.toggleIntegration);
  const addToast = useAppStore((s) => s.addToast);
  const can = useAppStore((s) => s.can);

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'general');
  const [selectedRole, setSelectedRole] = useState<RoleId>('ops_admin');
  const [auditSearch, setAuditSearch] = useState('');

  // Local editable settings state to power the Unsaved Changes Save Bar
  const [draft, setDraft] = useState(settings);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [feeForm, setFeeForm] = useState({ setupFee: '1000', monthlyFee: '500' });
  const [feeSaving, setFeeSaving] = useState(false);
  const [feeLoading, setFeeLoading] = useState(true);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setFeeLoading(true);
      try {
        const res = await fetchAffiliateFees();
        if (!cancelled) {
          setFeeForm({
            setupFee: String(res.data.setupFee),
            monthlyFee: String(res.data.monthlyFee),
          });
        }
      } catch (err) {
        if (!cancelled) {
          addToast({
            title: 'Could not load affiliate fees',
            description: err instanceof ApiClientError ? err.message : 'Try again',
            variant: 'error',
          });
        }
      } finally {
        if (!cancelled) setFeeLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [addToast]);

  const hasUnsavedChanges = useMemo(
    () =>
      JSON.stringify({
        platformName: draft.platformName,
        supportEmail: draft.supportEmail,
        timezone: draft.timezone,
        currency: draft.currency,
        customLogoDataUrl: draft.customLogoDataUrl,
        notifications: draft.notifications,
        security: draft.security,
      }) !==
      JSON.stringify({
        platformName: settings.platformName,
        supportEmail: settings.supportEmail,
        timezone: settings.timezone,
        currency: settings.currency,
        customLogoDataUrl: settings.customLogoDataUrl,
        notifications: settings.notifications,
        security: settings.security,
      }),
    [draft, settings]
  );

  const handleSave = () => {
    updateSettings({
      platformName: draft.platformName,
      supportEmail: draft.supportEmail,
      timezone: draft.timezone,
      currency: draft.currency,
      customLogoDataUrl: draft.customLogoDataUrl,
      notifications: draft.notifications,
      security: draft.security,
    });
  };

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((d) => ({ ...d, customLogoDataUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleFeeSave = async () => {
    const setupFee = Number(feeForm.setupFee);
    const monthlyFee = Number(feeForm.monthlyFee);
    if (!Number.isFinite(setupFee) || setupFee < 0 || !Number.isFinite(monthlyFee) || monthlyFee < 0) {
      addToast({
        title: 'Invalid fees',
        description: 'Setup and monthly fees must be zero or greater.',
        variant: 'error',
      });
      return;
    }
    setFeeSaving(true);
    try {
      const res = await updateAffiliateFees({ setupFee, monthlyFee });
      setFeeForm({
        setupFee: String(res.data.setupFee),
        monthlyFee: String(res.data.monthlyFee),
      });
      addToast({
        title: 'Affiliate fees saved',
        description: 'New account creation and monthly amounts are now active.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save affiliate fees',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setFeeSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.current) {
      addToast({
        title: 'Current password required',
        description: 'Enter your current password to continue.',
        variant: 'error',
      });
      return;
    }
    if (passwordForm.next.length < 8 || passwordForm.next !== passwordForm.confirm) {
      addToast({
        title: 'Password Validation Failed',
        description: 'New password must be 8+ characters and match confirmation.',
        variant: 'error',
      });
      return;
    }
    setPasswordSaving(true);
    try {
      await changePasswordRequest({
        currentPassword: passwordForm.current,
        newPassword: passwordForm.next,
        confirmPassword: passwordForm.confirm,
      });
      setPasswordForm({ current: '', next: '', confirm: '' });
      addToast({
        title: 'Password Changed',
        description: 'Your administrative credentials have been updated.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not change password',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((entry) =>
      `${entry.actorName} ${entry.actorRole} ${entry.action} ${entry.module} ${entry.target}`
        .toLowerCase()
        .includes(q)
    );
  }, [auditLogs, auditSearch]);

  const canEdit = can('settings', 'edit');

  return (
    <PageTransition className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Platform Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Workspace branding, access control, integrations, and audit trails.
          </p>
        </div>
      </div>

      <Tabs
        layoutId="settings-tabs"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'general', label: 'General', icon: <Globe className="w-4 h-4" /> },
          { id: 'affiliates', label: 'Affiliates', icon: <Wallet className="w-4 h-4" /> },
          { id: 'roles', label: 'Roles & Permissions', icon: <Shield className="w-4 h-4" /> },
          { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
          { id: 'security', label: 'Security', icon: <Lock className="w-4 h-4" /> },
          { id: 'integrations', label: 'Integrations', icon: <Plug className="w-4 h-4" /> },
          { id: 'audit', label: 'Audit Log', count: auditLogs.length, icon: <FileText className="w-4 h-4" /> },
        ]}
      />

      {/* Tab 1: General */}
      {activeTab === 'general' && (
        <Card className="max-w-3xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-[14px] bg-[var(--elevated)] border border-[var(--border)]">
                <BrandLogo compact={false} size="sm" customLogoUrl={draft.customLogoDataUrl} />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text)]">Brand Identity Mark</div>
                <div className="text-xs text-[var(--muted)] mt-0.5">
                  Upload a custom PNG/SVG logo or keep the BECOMING gold monogram
                </div>
              </div>
            </div>
            {canEdit && (
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--elevated)] border border-[var(--border)] hover:border-[color-mix(in_srgb,var(--border)_50%,var(--muted))] text-xs font-medium cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#F5A623]" />
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleLogoUpload(f);
                    }}
                  />
                </label>
                {draft.customLogoDataUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDraft((d) => ({ ...d, customLogoDataUrl: null }))}
                  >
                    Reset
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Platform Display Name
              </label>
              <input
                disabled={!canEdit}
                value={draft.platformName}
                onChange={(e) => setDraft({ ...draft, platformName: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Concierge Support Email
              </label>
              <input
                type="email"
                disabled={!canEdit}
                value={draft.supportEmail}
                onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Default Timezone
              </label>
              <Select
                disabled={!canEdit}
                value={draft.timezone}
                onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
                size="lg"
                className="w-full"
              >
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Billing Currency
              </label>
              <Select
                disabled={!canEdit}
                value={draft.currency}
                onChange={(e) =>
                  setDraft({ ...draft, currency: e.target.value as 'USD' | 'CAD' | 'EUR' })
                }
                size="lg"
                className="w-full"
              >
                <option value="USD">USD ($) — United States Dollar</option>
                <option value="CAD">CAD ($) — Canadian Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
              </Select>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'affiliates' && (
        <Card className="max-w-2xl space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text)]">Affiliate account fees</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Setup covers account creation and the first month. After that, affiliates pay the monthly fee.
              Change these amounts as the program grows.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Account creation / first month
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                disabled={!canEdit || feeLoading}
                value={feeForm.setupFee}
                onChange={(e) => setFeeForm((f) => ({ ...f, setupFee: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Monthly fee after first month
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                disabled={!canEdit || feeLoading}
                value={feeForm.monthlyFee}
                onChange={(e) => setFeeForm((f) => ({ ...f, monthlyFee: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
          </div>
          {canEdit && (
            <Button variant="primary" loading={feeSaving} onClick={() => void handleFeeSave()}>
              Save affiliate fees
            </Button>
          )}
        </Card>
      )}

      {/* Tab 2: Roles & Permissions Matrix */}
      {activeTab === 'roles' && (
        <Card className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[var(--text)]">
                Role-Based Permission Matrix
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Changes take effect immediately across navigation and action controls.
              </p>
            </div>

            <Tabs
              variant="segmented"
              layoutId="settings-role-select"
              activeTab={selectedRole}
              onChange={(id) => setSelectedRole(id as RoleId)}
              tabs={ROLES.map((r) => ({ id: r.id, label: r.label }))}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[var(--elevated)]/55 border-b border-[var(--border)] text-xs text-[var(--muted)]">
                  <th className="px-5 py-3.5 font-semibold">Module</th>
                  {ACTIONS.map((act) => (
                    <th key={act} className="px-4 py-3.5 text-center font-semibold capitalize">
                      {act}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {MODULES.map((mod) => (
                  <tr key={mod.key} className="hover:bg-[var(--elevated)]/40">
                    <td className="px-5 py-3.5 font-medium text-[var(--text)]">{mod.label}</td>
                    {ACTIONS.map((act) => {
                      const val = permissions[selectedRole]?.[mod.key]?.[act] ?? false;
                      const lockedSuperAdminSettings =
                        selectedRole === 'super_admin' && mod.key === 'settings';
                      return (
                        <td key={act} className="px-4 py-3.5 text-center">
                          <div className="inline-flex justify-center">
                            <Toggle
                              size="sm"
                              checked={val}
                              disabled={!canEdit || lockedSuperAdminSettings}
                              onChange={(next) => {
                                updatePermission(selectedRole, mod.key, act, next);
                                addToast({
                                  title: 'Permission Updated',
                                  description: `${selectedRole} · ${mod.label} (${act}: ${next ? 'Allowed' : 'Denied'})`,
                                  variant: 'info',
                                });
                              }}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 3: Notifications */}
      {activeTab === 'notifications' && (
        <Card className="max-w-3xl space-y-5">
          <div>
            <h2 className="text-xl font-semibold text-[var(--text)]">
              Notification Preferences
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Choose which operational events trigger Email vs. In-App alerts
            </p>
          </div>

          <div className="divide-y divide-[var(--border)]">
            {(
              [
                { key: 'newOrder', label: 'New Patient Orders', desc: 'Alert when a new prescription checkout completes.' },
                { key: 'routingFailure', label: 'Pharmacy Routing Exceptions', desc: 'Critical alerts when failover routing triggers.' },
                { key: 'leadConverted', label: 'Lead Conversions', desc: 'Celebrate when a lead converts to an active patient.' },
                { key: 'clinicalFlag', label: 'Clinical & Address Flags', desc: 'Immediate warning when cold-chain or intake checks fail.' },
                { key: 'dailyDigest', label: 'Executive Morning Digest', desc: 'Summary of revenue, SLA, and pipeline conversion at 8:00 AM.' },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-medium text-[var(--text)]">{item.label}</div>
                  <div className="text-xs text-[var(--muted)]">{item.desc}</div>
                </div>
                <div className="flex items-center gap-6 shrink-0">
                  <Toggle
                    size="sm"
                    label="Email"
                    disabled={!canEdit}
                    checked={draft.notifications[item.key].email}
                    onChange={(email) =>
                      setDraft((d) => ({
                        ...d,
                        notifications: {
                          ...d.notifications,
                          [item.key]: { ...d.notifications[item.key], email },
                        },
                      }))
                    }
                  />
                  <Toggle
                    size="sm"
                    label="In-App"
                    disabled={!canEdit}
                    checked={draft.notifications[item.key].inApp}
                    onChange={(inApp) =>
                      setDraft((d) => ({
                        ...d,
                        notifications: {
                          ...d.notifications,
                          [item.key]: { ...d.notifications[item.key], inApp },
                        },
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab 4: Security */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--text)]">
              Access & Session Protection
            </h2>
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[var(--elevated)]/60 border border-[var(--border)] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--text)]">
                    Two-Factor Authentication (2FA)
                  </div>
                  <div className="text-xs text-[var(--muted)] mt-0.5">
                    Require hardware key or authenticator app on sign-in
                  </div>
                </div>
                <Toggle
                  checked={draft.security.twoFactorEnabled}
                  disabled={!canEdit}
                  onChange={(twoFactorEnabled) =>
                    setDraft((d) => ({ ...d, security: { ...d.security, twoFactorEnabled } }))
                  }
                />
              </div>

              <div className="p-4 rounded-lg bg-[var(--elevated)]/60 border border-[var(--border)] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--text)]">
                    Enforce Strong Passwords
                  </div>
                  <div className="text-xs text-[var(--muted)] mt-0.5">
                    Minimum 12 characters with mixed case and symbols
                  </div>
                </div>
                <Toggle
                  checked={draft.security.enforceStrongPasswords}
                  disabled={!canEdit}
                  onChange={(enforceStrongPasswords) =>
                    setDraft((d) => ({
                      ...d,
                      security: { ...d.security, enforceStrongPasswords },
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Idle Session Timeout
                </label>
                <Select
                  disabled={!canEdit}
                  value={draft.security.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      security: { ...d.security, sessionTimeoutMinutes: Number(e.target.value) },
                    }))
                  }
                  size="md"
                  className="w-full"
                >
                  <option value={15}>15 minutes (Strict HIPAA)</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={240}>4 hours</option>
                </Select>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-semibold text-[var(--text)] mb-4">
              Change Password
            </h2>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Current Password</label>
                <input
                  type="password"
                  value={passwordForm.current}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">New Password</label>
                <input
                  type="password"
                  value={passwordForm.next}
                  onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <Button type="submit" variant="primary" size="md" loading={passwordSaving}>
                Update Password
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Tab 5: Integrations */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {settings.integrations.map((intg) => (
            <Card key={intg.id} className="flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#F5A623]">{intg.category}</div>
                    <h3 className="text-lg font-semibold text-[var(--text)] mt-0.5">
                      {intg.name}
                    </h3>
                  </div>
                  <Badge variant={intg.connected ? 'success' : 'neutral'}>
                    {intg.connected ? 'Connected' : 'Inactive'}
                  </Badge>
                </div>
                <p className="mt-2.5 text-xs text-[var(--muted)] leading-relaxed">
                  {intg.description}
                </p>
              </div>
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--muted)] truncate">
                  {intg.connected ? `Synced ${formatDateTime(intg.lastSynced)}` : 'Not connected'}
                </span>
                <Button
                  variant={intg.connected ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={!canEdit}
                  onClick={() => toggleIntegration(intg.id)}
                >
                  {intg.connected ? 'Disconnect' : 'Connect'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 6: Audit Log */}
      {activeTab === 'audit' && (
        <Card padding="none">
          <div className="p-5 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text)]">
                Administrative Audit Trail
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Every create, edit, status change, and role switch is logged in real time.
              </p>
            </div>
            <SearchInput
              value={auditSearch}
              onChange={setAuditSearch}
              placeholder="Filter actor, action, or target..."
              className="w-full sm:w-64"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--elevated)]/45 text-xs text-[var(--muted)]">
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-5 py-3 text-right">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-xs">
                {filteredAudit.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[var(--elevated)]/50">
                    <td className="px-5 py-3 text-[var(--muted)] tabular-nums whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--text)]">{entry.actorName}</div>
                      <div className="text-[11px] text-[var(--muted)]">{entry.actorRole}</div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{entry.module}</Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--text)]">{entry.action}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{entry.target}</td>
                    <td className="px-5 py-3 text-right font-mono text-[var(--muted)]">
                      {entry.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Sticky Unsaved Changes Bar */}
      <AnimatePresence>
        {hasUnsavedChanges && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-[14px] glass-surface border border-[#F5A623]/50 shadow-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="text-sm font-medium text-[var(--text)]">
              You have unsaved configuration changes.
            </div>
            <div className="flex items-center gap-2.5">
              <Button variant="ghost" size="sm" onClick={() => setDraft(settings)}>
                Discard
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Save className="w-3.5 h-3.5" />}
                onClick={handleSave}
              >
                Save Changes
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
};
