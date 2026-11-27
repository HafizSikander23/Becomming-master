import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { PatientStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate, formatDateTime, formatRelativeTime } from '../utils/format';

export const PatientDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const patients = useAppStore((s) => s.patients);
  const orders = useAppStore((s) => s.orders);
  const treatments = useAppStore((s) => s.treatments);
  const pharmacies = useAppStore((s) => s.pharmacies);
  const updatePatient = useAppStore((s) => s.updatePatient);
  const deletePatient = useAppStore((s) => s.deletePatient);
  const addPatientNote = useAppStore((s) => s.addPatientNote);
  const addOrder = useAppStore((s) => s.addOrder);
  const can = useAppStore((s) => s.can);

  const [activeTab, setActiveTab] = useState('overview');
  const [noteInput, setNoteInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const patient = patients.find((p) => p.id === id);

  const patientOrders = useMemo(
    () => orders.filter((o) => o.patientId === id),
    [orders, id]
  );

  const assignedTreatment = useMemo(
    () => treatments.find((t) => t.id === patient?.assignedTreatmentId),
    [treatments, patient]
  );

  if (!patient) {
    return (
      <PageTransition>
        <Card>
          <EmptyState
            title="Patient not found"
            description="This patient record may have been removed or the ID is invalid."
            actionLabel="Back to Patients"
            onAction={() => navigate('/patients')}
          />
        </Card>
      </PageTransition>
    );
  }

  const handleQuickOrder = () => {
    if (!assignedTreatment) return;
    const pharmacy =
      pharmacies.find((ph) => ph.licensedStates.includes(patient.state)) ?? pharmacies[0];
    const created = addOrder({
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      patientState: patient.state,
      treatmentId: assignedTreatment.id,
      treatmentName: assignedTreatment.name,
      variantLabel: assignedTreatment.variants[0]?.label ?? 'Standard Protocol',
      pharmacyId: pharmacy.id,
      pharmacyName: pharmacy.name,
      amount: assignedTreatment.monthlyPrice,
      consultationFee: assignedTreatment.consultationCost,
      shippingFee: 0,
      billingCycle: 'Monthly',
      status: 'Pending',
    });
    navigate(`/orders/${created.id}`);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    addPatientNote(patient.id, noteInput.trim());
    setNoteInput('');
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/patients')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[#F5A623] transition-colors cursor-pointer mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Patient Directory
        </button>

        {/* Patient Header Card */}
        <Card>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <Avatar name={`${patient.firstName} ${patient.lastName}`} size="lg" gold />
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[var(--text)]">
                    {patient.firstName} {patient.lastName}
                  </h1>
                  <span className="font-mono text-xs text-[var(--muted)]">{patient.id}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#F5A623]" />
                    {patient.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#F5A623]" />
                    {patient.phone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#F5A623]" />
                    {patient.city}, {patient.state}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#F5A623]" />
                    Joined {formatDate(patient.joinedDate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Inline Editable Status Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--muted)]">Status:</span>
                <select
                  aria-label="Patient status"
                  disabled={!can('patients', 'edit')}
                  value={patient.status}
                  onChange={(e) =>
                    updatePatient(patient.id, { status: e.target.value as PatientStatus })
                  }
                  className="h-9 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:border-[#F5A623] focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Flagged">Flagged</option>
                </select>
              </div>

              {can('orders', 'create') && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={handleQuickOrder}
                >
                  Create Order
                </Button>
              )}

              {can('patients', 'delete') && (
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={<Trash2 className="w-4 h-4" />}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete
                </Button>
              )}
            </div>
          </div>

          {/* Summary Strip */}
          <div className="mt-6 pt-5 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[var(--muted)]">Lifetime Value</div>
              <div className="font-serif-display text-2xl font-semibold text-gold-gradient tabular-nums mt-0.5">
                {formatCurrency(patient.lifetimeValue)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Total Orders</div>
              <div className="font-serif-display text-2xl font-semibold text-[var(--text)] tabular-nums mt-0.5">
                {patientOrders.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Channel</div>
              <div className="text-sm font-medium text-[var(--text)] mt-1.5">
                {patient.channel}
                {patient.partnerName ? ` · ${patient.partnerName}` : ''}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Active Protocol</div>
              <div className="text-sm font-medium text-[var(--text)] mt-1.5 truncate">
                {patient.assignedTreatmentName}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs
        layoutId="patient-detail-tabs"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'orders', label: 'Orders', count: patientOrders.length },
          { id: 'treatments', label: 'Treatments' },
          { id: 'notes', label: 'Notes', count: patient.notes.length },
          { id: 'activity', label: 'Activity Timeline', count: patient.activity.length },
        ]}
      />

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] mb-4">
              Clinical & Demographic Profile
            </h3>
            <dl className="grid grid-cols-2 gap-y-4 gap-x-4 text-sm">
              <div>
                <dt className="text-xs text-[var(--muted)]">Date of Birth</dt>
                <dd className="mt-1 font-medium tabular-nums">{formatDate(patient.dob)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Gender</dt>
                <dd className="mt-1 font-medium">{patient.gender}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-[var(--muted)]">Shipping Address</dt>
                <dd className="mt-1 font-medium">
                  {patient.address}, {patient.city}, {patient.state} {patient.zip}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Account Status</dt>
                <dd className="mt-1">
                  <Badge variant={getStatusBadgeVariant(patient.status)}>{patient.status}</Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Last Order Date</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {patient.lastOrderDate === '—' ? 'No orders yet' : formatDate(patient.lastOrderDate)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] mb-4">
              Assigned Protocol Summary
            </h3>
            {assignedTreatment ? (
              <div className="space-y-4">
                <div>
                  <div className="text-base font-semibold text-[var(--text)]">
                    {assignedTreatment.name}
                  </div>
                  <div className="text-xs text-[#F5A623] mt-0.5">{assignedTreatment.category}</div>
                  <p className="mt-2 text-xs text-[var(--muted)] leading-relaxed">
                    {assignedTreatment.description}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border)] text-xs">
                  <div>
                    <span className="text-[var(--muted)]">Monthly Rate</span>
                    <div className="font-semibold text-[var(--text)] mt-0.5 tabular-nums">
                      {formatCurrency(assignedTreatment.monthlyPrice)}/mo
                    </div>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">Quarterly Rate</span>
                    <div className="font-semibold text-[var(--text)] mt-0.5 tabular-nums">
                      {formatCurrency(assignedTreatment.quarterlyPrice)}/qtr
                    </div>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/treatments/${assignedTreatment.id}`)}
                >
                  Inspect Protocol Configuration
                </Button>
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">No active treatment assigned.</p>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'orders' && (
        <Card padding="none">
          {patientOrders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="This patient has not placed a prescription order yet."
              actionLabel={can('orders', 'create') ? 'Create First Order' : undefined}
              onAction={can('orders', 'create') ? handleQuickOrder : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--elevated)]/40 text-xs text-[var(--muted)]">
                    <th className="px-5 py-3">Order ID</th>
                    <th className="px-4 py-3">Treatment & Variant</th>
                    <th className="px-4 py-3">Pharmacy</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {patientOrders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/orders/${o.id}`)}
                      className="hover:bg-[var(--elevated)]/65 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#F5A623]">
                        {o.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[var(--text)]">{o.treatmentName}</div>
                        <div className="text-xs text-[var(--muted)]">{o.variantLabel}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)]">{o.pharmacyName}</td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                        {formatCurrency(o.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={getStatusBadgeVariant(o.status)}>{o.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-[var(--muted)] tabular-nums">
                        {formatDate(o.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === 'treatments' && (
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Reassign Clinical Treatment
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Update this patient&apos;s primary telehealth protocol
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {treatments.map((tr) => {
              const isAssigned = tr.id === patient.assignedTreatmentId;
              return (
                <div
                  key={tr.id}
                  className={`p-4 rounded-[12px] border flex items-center justify-between gap-3 ${
                    isAssigned
                      ? 'border-[#F5A623] bg-[#F5A623]/8'
                      : 'border-[var(--border)] bg-[var(--elevated)]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text)] truncate">
                      {tr.name}
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {tr.category} · {formatCurrency(tr.monthlyPrice)}/mo
                    </div>
                  </div>
                  {isAssigned ? (
                    <Badge variant="gold">Assigned</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!can('patients', 'edit')}
                      onClick={() =>
                        updatePatient(patient.id, {
                          assignedTreatmentId: tr.id,
                          assignedTreatmentName: tr.name,
                        })
                      }
                    >
                      Assign
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {activeTab === 'notes' && (
        <div className="space-y-4">
          {can('patients', 'edit') && (
            <Card>
              <form onSubmit={handleAddNote} className="space-y-3">
                <label className="block text-xs font-medium text-[var(--muted)]">
                  Add Care Coordination Note
                </label>
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Document concierge call, dosage preference, or shipping instruction..."
                  className="w-full p-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[#F5A623] focus:outline-none"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
                    Save Note
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {patient.notes.length === 0 ? (
            <Card>
              <EmptyState
                title="No notes recorded"
                description="Add internal clinical coordination or concierge notes above."
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {patient.notes.map((n) => (
                <Card key={n.id} padding="sm">
                  <div className="flex items-center justify-between text-xs text-[var(--muted)] mb-1.5">
                    <span className="font-semibold text-[var(--text)]">{n.author}</span>
                    <span>{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="text-sm text-[var(--text)] leading-relaxed">{n.content}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <Card>
          {patient.activity.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="Order milestones, status changes, and clinical reviews will appear here."
            />
          ) : (
            <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[var(--border)]">
              {patient.activity.map((act) => (
                <div key={act.id} className="relative">
                  <span className="absolute -left-[22px] top-1 w-3 h-3 rounded-full bg-gold-gradient ring-4 ring-[var(--surface)]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--text)]">{act.title}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">{act.description}</p>
                  <div className="mt-1 text-[11px] text-[var(--muted)]/80">Actor: {act.actor}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          deletePatient(patient.id);
          navigate('/patients');
        }}
        title="Delete Patient Profile?"
        description={`This will permanently remove ${patient.firstName} ${patient.lastName} from the BECOMING directory.`}
        confirmLabel="Delete"
      />
    </PageTransition>
  );
};
