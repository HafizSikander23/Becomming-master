import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Filter,
  Flag,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import { US_STATES } from '../data/mockData';
import type { AcquisitionChannel, Patient, PatientStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { SearchInput } from '../components/ui/SearchInput';
import { FilterChips, type ActiveFilterChip } from '../components/ui/FilterChips';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Drawer } from '../components/ui/Drawer';
import { Stepper } from '../components/ui/Stepper';
import { Dropdown } from '../components/ui/Dropdown';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDate } from '../utils/format';

interface PatientFormState {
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
  partnerName: string;
  assignedTreatmentId: string;
}

const EMPTY_FORM: PatientFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  dob: '1986-05-15',
  gender: 'Female',
  address: '',
  city: '',
  state: 'CA',
  zip: '',
  status: 'Active',
  channel: 'B2C Direct',
  partnerName: '',
  assignedTreatmentId: 'tr-1',
};

export const PatientsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading } = useSimulatedLoading(500);

  const patients = useAppStore((s) => s.patients);
  const treatments = useAppStore((s) => s.treatments);
  const addPatient = useAppStore((s) => s.addPatient);
  const updatePatient = useAppStore((s) => s.updatePatient);
  const deletePatient = useAppStore((s) => s.deletePatient);
  const bulkUpdatePatientsStatus = useAppStore((s) => s.bulkUpdatePatientsStatus);
  const addToast = useAppStore((s) => s.addToast);
  const can = useAppStore((s) => s.can);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filters
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [treatmentFilter, setTreatmentFilter] = useState<string>('ALL');
  const [channelFilter, setChannelFilter] = useState<string>('ALL');
  const [dateJoinedFrom, setDateJoinedFrom] = useState<string>('');

  // Multi-step Add/Edit Drawer
  const [formOpen, setFormOpen] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<PatientFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new' && can('patients', 'create')) {
      openCreateDrawer();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openCreateDrawer = () => {
    setEditingPatientId(null);
    setForm({ ...EMPTY_FORM, assignedTreatmentId: treatments[0]?.id ?? 'tr-1' });
    setStep(0);
    setFormError('');
    setFormOpen(true);
  };

  const openEditDrawer = (patient: Patient) => {
    setEditingPatientId(patient.id);
    setForm({
      firstName: patient.firstName,
      lastName: patient.lastName,
      email: patient.email,
      phone: patient.phone,
      dob: patient.dob,
      gender: patient.gender,
      address: patient.address,
      city: patient.city,
      state: patient.state,
      zip: patient.zip,
      status: patient.status,
      channel: patient.channel,
      partnerName: patient.partnerName || '',
      assignedTreatmentId: patient.assignedTreatmentId,
    });
    setStep(0);
    setFormError('');
    setFormOpen(true);
  };

  const filteredPatients = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return patients.filter((p) => {
      if (q) {
        const hay = `${p.firstName} ${p.lastName} ${p.email} ${p.phone} ${p.id} ${p.assignedTreatmentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (stateFilter !== 'ALL' && p.state !== stateFilter) return false;
      if (treatmentFilter !== 'ALL' && p.assignedTreatmentId !== treatmentFilter) return false;
      if (channelFilter !== 'ALL' && p.channel !== channelFilter) return false;
      if (dateJoinedFrom && p.joinedDate < dateJoinedFrom) return false;
      return true;
    });
  }, [patients, debouncedSearch, statusFilter, stateFilter, treatmentFilter, channelFilter, dateJoinedFrom]);

  const filterChips: ActiveFilterChip[] = useMemo(() => {
    const list: ActiveFilterChip[] = [];
    if (statusFilter !== 'ALL') {
      list.push({ key: 'status', label: 'Status', value: statusFilter, onRemove: () => setStatusFilter('ALL') });
    }
    if (stateFilter !== 'ALL') {
      list.push({ key: 'state', label: 'State', value: stateFilter, onRemove: () => setStateFilter('ALL') });
    }
    if (treatmentFilter !== 'ALL') {
      const tr = treatments.find((t) => t.id === treatmentFilter);
      list.push({
        key: 'treatment',
        label: 'Treatment',
        value: tr?.name ?? treatmentFilter,
        onRemove: () => setTreatmentFilter('ALL'),
      });
    }
    if (channelFilter !== 'ALL') {
      list.push({ key: 'channel', label: 'Source', value: channelFilter, onRemove: () => setChannelFilter('ALL') });
    }
    if (dateJoinedFrom) {
      list.push({
        key: 'joined',
        label: 'Joined After',
        value: dateJoinedFrom,
        onRemove: () => setDateJoinedFrom(''),
      });
    }
    return list;
  }, [statusFilter, stateFilter, treatmentFilter, channelFilter, dateJoinedFrom, treatments]);

  const clearFilters = () => {
    setStatusFilter('ALL');
    setStateFilter('ALL');
    setTreatmentFilter('ALL');
    setChannelFilter('ALL');
    setDateJoinedFrom('');
    setSearch('');
  };

  const validateStep = (s: number): boolean => {
    setFormError('');
    if (s === 0) {
      if (!form.firstName.trim() || !form.lastName.trim()) {
        setFormError('First name and last name are required.');
        return false;
      }
      if (!form.email.includes('@')) {
        setFormError('A valid email address is required.');
        return false;
      }
    }
    if (s === 1) {
      if (!form.phone.trim() || !form.address.trim() || !form.city.trim()) {
        setFormError('Phone, street address, and city are required.');
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep(step)) setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmitForm = () => {
    if (!validateStep(0) || !validateStep(1)) return;
    const selectedTr = treatments.find((t) => t.id === form.assignedTreatmentId);
    const payload = {
      ...form,
      partnerName: form.channel === 'B2B Partner' ? form.partnerName || 'Corporate Partner' : undefined,
      assignedTreatmentName: selectedTr?.name ?? 'Custom Protocol',
    };

    if (editingPatientId) {
      updatePatient(editingPatientId, payload);
    } else {
      addPatient(payload);
    }
    setFormOpen(false);
  };

  const handleExportCsv = (rows: Patient[]) => {
    const header = 'ID,Name,Email,Phone,State,Status,Channel,Treatment,Joined\n';
    const body = rows
      .map(
        (p) =>
          `${p.id},"${p.firstName} ${p.lastName}",${p.email},"${p.phone}",${p.state},${p.status},"${p.channel}","${p.assignedTreatmentName}",${p.joinedDate}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `becoming-patients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: `Exported ${rows.length} patients to CSV`, variant: 'info' });
  };

  const columns: ColumnDef<Patient>[] = [
    {
      key: 'name',
      header: 'Patient',
      sortable: true,
      sortValue: (p) => `${p.firstName} ${p.lastName}`,
      render: (p) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <Avatar name={`${p.firstName} ${p.lastName}`} size="sm" />
          <div className="min-w-0">
            <div className="font-medium text-[var(--text)] truncate">
              {p.firstName} {p.lastName}
            </div>
            <div className="text-xs text-[var(--muted)] truncate">{p.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (p) => <span className="text-xs tabular-nums whitespace-nowrap">{p.phone}</span>,
    },
    {
      key: 'state',
      header: 'State',
      sortable: true,
      sortValue: (p) => p.state,
      render: (p) => (
        <span className="text-xs font-medium text-[var(--text)]">{p.state}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (p) => p.status,
      render: (p) => <Badge variant={getStatusBadgeVariant(p.status)}>{p.status}</Badge>,
    },
    {
      key: 'treatment',
      header: 'Assigned Treatment',
      sortable: true,
      sortValue: (p) => p.assignedTreatmentName,
      render: (p) => (
        <div className="max-w-[210px]">
          <div className="text-xs font-medium text-[var(--text)] truncate">
            {p.assignedTreatmentName}
          </div>
          <div className="text-[11px] text-[var(--muted)]">{p.channel}</div>
        </div>
      ),
    },
    {
      key: 'lastOrder',
      header: 'Last Order',
      sortable: true,
      sortValue: (p) => p.lastOrderDate,
      render: (p) => (
        <span className="text-xs text-[var(--muted)] tabular-nums whitespace-nowrap">
          {p.lastOrderDate === '—' ? '—' : formatDate(p.lastOrderDate)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (p) => (
        <div onClick={(e) => e.stopPropagation()} className="flex justify-end">
          <Dropdown
            trigger={
              <button
                type="button"
                aria-label={`Actions for ${p.firstName} ${p.lastName}`}
                className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            }
            items={[
              {
                label: 'View Profile',
                icon: <Eye className="w-3.5 h-3.5" />,
                onClick: () => navigate(`/patients/${p.id}`),
              },
              {
                label: 'Edit Details',
                icon: <Edit3 className="w-3.5 h-3.5" />,
                disabled: !can('patients', 'edit'),
                onClick: () => openEditDrawer(p),
              },
              {
                label: 'Delete Patient',
                icon: <Trash2 className="w-3.5 h-3.5" />,
                danger: true,
                divider: true,
                disabled: !can('patients', 'delete'),
                onClick: () => setDeleteTarget(p),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const selectedTrObj = treatments.find((t) => t.id === form.assignedTreatmentId);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)]">
            Patient Directory
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage B2C and B2B clinical members, active treatment protocols, and care history.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={() => handleExportCsv(filteredPatients)}
          >
            Export CSV
          </Button>
          {can('patients', 'create') && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={openCreateDrawer}
            >
              Add Patient
            </Button>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by patient name, email, phone, ID, or treatment..."
          className="w-full md:max-w-md"
        />

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<Filter className="w-4 h-4 text-[#F5A623]" />}
            onClick={() => setFilterDrawerOpen(true)}
          >
            Filters{filterChips.length > 0 ? ` (${filterChips.length})` : ''}
          </Button>
        </div>
      </div>

      <FilterChips chips={filterChips} onClearAll={clearFilters} />

      <DataTable
        data={filteredPatients}
        columns={columns}
        loading={loading}
        selectable={can('patients', 'edit')}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onRowClick={(p) => navigate(`/patients/${p.id}`)}
        emptyTitle="No matching patients"
        emptyDescription="No patient profiles match your current search or filter criteria."
        emptyActionLabel="Reset Filters"
        onEmptyAction={clearFilters}
        bulkActionsBar={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-[#3DDC97]" />}
              onClick={() => {
                bulkUpdatePatientsStatus(selectedIds, 'Active');
                setSelectedIds([]);
              }}
            >
              Set Active
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Flag className="w-3.5 h-3.5 text-[#FF5C6C]" />}
              onClick={() => {
                bulkUpdatePatientsStatus(selectedIds, 'Flagged');
                setSelectedIds([]);
              }}
            >
              Flag Selected
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={() =>
                handleExportCsv(patients.filter((p) => selectedIds.includes(p.id)))
              }
            >
              Export Selected
            </Button>
          </>
        }
      />

      {/* Filter Drawer */}
      <Drawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title="Filter Patients"
        subtitle="Narrow directory results across clinical and geographic attributes"
        footer={
          <>
            <Button variant="ghost" onClick={clearFilters}>
              Clear All
            </Button>
            <Button variant="primary" onClick={() => setFilterDrawerOpen(false)}>
              Apply Filters
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Inactive">Inactive</option>
              <option value="Flagged">Flagged</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">State</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              <option value="ALL">All States</option>
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Assigned Treatment
            </label>
            <select
              value={treatmentFilter}
              onChange={(e) => setTreatmentFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              <option value="ALL">All Treatments</option>
              {treatments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Acquisition Source (B2C / B2B)
            </label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            >
              <option value="ALL">All Sources</option>
              <option value="B2C Direct">B2C Direct</option>
              <option value="B2B Partner">B2B Partner</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Joined On or After
            </label>
            <input
              type="date"
              value={dateJoinedFrom}
              onChange={(e) => setDateJoinedFrom(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            />
          </div>
        </div>
      </Drawer>

      {/* Multi-Step Add/Edit Patient Drawer */}
      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        width="lg"
        title={editingPatientId ? 'Edit Patient Profile' : 'Enroll New Patient'}
        subtitle="Complete clinical onboarding and treatment assignment"
        footer={
          <div className="w-full flex items-center justify-between">
            <Button
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              Back
            </Button>
            <div className="flex items-center gap-2.5">
              <Button variant="secondary" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              {step < 3 ? (
                <Button variant="primary" onClick={handleNextStep}>
                  Continue
                </Button>
              ) : (
                <Button variant="primary" onClick={handleSubmitForm}>
                  {editingPatientId ? 'Save Changes' : 'Create Patient'}
                </Button>
              )}
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          <Stepper
            steps={['Personal', 'Address', 'Treatment', 'Review']}
            currentStep={step}
            onStepClick={(idx) => setStep(idx)}
          />

          {formError && (
            <div className="p-3 rounded-[10px] bg-[#FF5C6C]/12 border border-[#FF5C6C]/30 text-xs text-[#FF5C6C]">
              {formError}
            </div>
          )}

          {step === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  First Name *
                </label>
                <input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder="Camille"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Last Name *
                </label>
                <input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  placeholder="Laurent"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="patient@example.com"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Not specified">Prefer not to say</option>
                </select>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Phone Number *
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(305) 555-0192"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Street Address *
                </label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="1420 Brickell Bay Dr, Apt 18B"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  City *
                </label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Miami"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    State
                  </label>
                  <select
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full h-10 px-2.5 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                  >
                    {US_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    ZIP
                  </label>
                  <input
                    value={form.zip}
                    onChange={(e) => setForm({ ...form, zip: e.target.value })}
                    placeholder="33131"
                    className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Assigned Clinical Treatment
                </label>
                <select
                  value={form.assignedTreatmentId}
                  onChange={(e) => setForm({ ...form, assignedTreatmentId: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {treatments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category} — ${t.monthlyPrice}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Patient Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })}
                    className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Flagged">Flagged</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Acquisition Channel
                  </label>
                  <select
                    value={form.channel}
                    onChange={(e) =>
                      setForm({ ...form, channel: e.target.value as AcquisitionChannel })
                    }
                    className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                  >
                    <option value="B2C Direct">B2C Direct</option>
                    <option value="B2B Partner">B2B Partner</option>
                  </select>
                </div>
              </div>
              {form.channel === 'B2B Partner' && (
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    B2B Partner Organization
                  </label>
                  <input
                    value={form.partnerName}
                    onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
                    placeholder="Equinox Executive Wellness"
                    className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="rounded-[14px] bg-[var(--elevated)]/60 border border-[var(--border)] p-5 space-y-4 text-sm">
              <div className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Review Enrollment Summary
              </div>
              <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                <div>
                  <div className="text-[var(--muted)]">Full Name</div>
                  <div className="font-medium text-[var(--text)] mt-0.5">
                    {form.firstName} {form.lastName}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--muted)]">Email</div>
                  <div className="font-medium text-[var(--text)] mt-0.5">{form.email}</div>
                </div>
                <div>
                  <div className="text-[var(--muted)]">Phone</div>
                  <div className="font-medium text-[var(--text)] mt-0.5">{form.phone}</div>
                </div>
                <div>
                  <div className="text-[var(--muted)]">Location</div>
                  <div className="font-medium text-[var(--text)] mt-0.5">
                    {form.city}, {form.state} {form.zip}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--muted)]">Assigned Treatment</div>
                  <div className="font-medium text-[#F5A623] mt-0.5">
                    {selectedTrObj?.name}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--muted)]">Status & Source</div>
                  <div className="font-medium text-[var(--text)] mt-0.5">
                    {form.status} · {form.channel}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePatient(deleteTarget.id)}
        title="Delete Patient Record?"
        description={`Are you sure you want to remove ${deleteTarget?.firstName} ${deleteTarget?.lastName} (${deleteTarget?.id})? This action cannot be undone.`}
        confirmLabel="Delete Patient"
      />
    </PageTransition>
  );
};
