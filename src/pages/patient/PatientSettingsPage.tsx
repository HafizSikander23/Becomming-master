import React, { useEffect, useState } from 'react';
import * as patientPortalApi from '../../api/patientPortal';
import type { PatientProfile } from '../../api/patientPortal';
import { PageTransition } from '../../components/ui/PageTransition';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { Skeleton } from '../../components/ui/Skeleton';
import { ApiClientError } from '../../api/client';
import { changePasswordRequest } from '../../api/auth';
import { useAppStore } from '../../store/useAppStore';

export const PatientSettingsPage: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);
  const currentUser = useAppStore((s) => s.currentUser);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    shippingAddress: '',
    shippingApt: '',
    shippingCity: '',
    shippingState: '',
    shippingZip: '',
  });
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await patientPortalApi.fetchPatientProfile();
        if (cancelled) return;
        setProfile(res.data);
        setForm({
          firstName: res.data.firstName,
          lastName: res.data.lastName,
          phone: res.data.phone,
          shippingAddress: res.data.shippingAddress,
          shippingApt: res.data.shippingApt,
          shippingCity: res.data.shippingCity,
          shippingState: res.data.shippingState,
          shippingZip: res.data.shippingZip,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load settings');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await patientPortalApi.updatePatientSettings(form);
      setProfile(res.data);
      addToast({
        title: 'Profile saved',
        description: 'Your patient details were updated.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Could not save profile',
        description: err instanceof ApiClientError ? err.message : 'Try again',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.next.length < 8 || passwordForm.next !== passwordForm.confirm) {
      addToast({
        title: 'Password validation failed',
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
        title: 'Password changed',
        description: 'Use the new password the next time you sign in.',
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

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <Card className="max-w-lg">
        <h2 className="text-lg font-semibold">Couldn’t load settings</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{error || 'Unknown error'}</p>
      </Card>
    );
  }

  return (
    <PageTransition className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Profile, shipping, and password for {profile.email}.</p>
      </div>

      <Card>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="First name">
              <Input
                value={form.firstName}
                onChange={(e) => setForm((current) => ({ ...current, firstName: e.target.value }))}
              />
            </Field>
            <Field label="Last name">
              <Input
                value={form.lastName}
                onChange={(e) => setForm((current) => ({ ...current, lastName: e.target.value }))}
              />
            </Field>
          </div>
          <Field label="Phone">
            <Input
              value={form.phone}
              onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value }))}
            />
          </Field>
          <Field label="Shipping address">
            <Input
              value={form.shippingAddress}
              onChange={(e) => setForm((current) => ({ ...current, shippingAddress: e.target.value }))}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Apt / suite">
              <Input
                value={form.shippingApt}
                onChange={(e) => setForm((current) => ({ ...current, shippingApt: e.target.value }))}
              />
            </Field>
            <Field label="City">
              <Input
                value={form.shippingCity}
                onChange={(e) => setForm((current) => ({ ...current, shippingCity: e.target.value }))}
              />
            </Field>
            <Field label="State">
              <Input
                value={form.shippingState}
                onChange={(e) => setForm((current) => ({ ...current, shippingState: e.target.value }))}
              />
            </Field>
            <Field label="ZIP">
              <Input
                value={form.shippingZip}
                onChange={(e) => setForm((current) => ({ ...current, shippingZip: e.target.value }))}
              />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={saving}>
              Save profile
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="text-base font-semibold">Password</h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Update the password for {currentUser?.email || profile.email}.
        </p>
        <form onSubmit={savePassword} className="space-y-4 max-w-md">
          <Field label="Current password">
            <Input
              type="password"
              autoComplete="current-password"
              value={passwordForm.current}
              onChange={(e) => setPasswordForm((current) => ({ ...current, current: e.target.value }))}
            />
          </Field>
          <Field label="New password" hint="At least 8 characters">
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordForm.next}
              onChange={(e) => setPasswordForm((current) => ({ ...current, next: e.target.value }))}
            />
          </Field>
          <Field label="Confirm new password">
            <Input
              type="password"
              autoComplete="new-password"
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm((current) => ({ ...current, confirm: e.target.value }))}
            />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={passwordSaving}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </PageTransition>
  );
};
