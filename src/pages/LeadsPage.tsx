import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Clock,
  Kanban,
  Plus,
  Send,
  Sparkles,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import { useAppStore, getOwnerInitials } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import { DEMO_USERS, US_STATES } from '../data/mockData';
import type { Lead, LeadSource, LeadStage } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { SearchInput } from '../components/ui/SearchInput';
import { Tabs } from '../components/ui/Tabs';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Skeleton } from '../components/ui/Skeleton';
import { cn, formatCurrency, formatDateTime, formatRelativeTime } from '../utils/format';

const STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Qualified',
  'Consultation Scheduled',
  'Converted',
  'Lost',
];

const SOURCES: LeadSource[] = ['Website', 'Referral', 'Ads', 'Partner'];

interface LeadFormState {
  name: string;
  email: string;
  phone: string;
  state: string;
  source: LeadSource;
  interestedTreatmentId: string;
  stage: LeadStage;
  score: number;
  estimatedValue: number;
  ownerName: string;
}

const EMPTY_LEAD: LeadFormState = {
  name: '',
  email: '',
  phone: '',
  state: 'CA',
  source: 'Website',
  interestedTreatmentId: 'tr-1',
  stage: 'New',
  score: 82,
  estimatedValue: 599,
  ownerName: 'Elena Rostova',
};

export const LeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading } = useSimulatedLoading(500);

  const leads = useAppStore((s) => s.leads);
  const treatments = useAppStore((s) => s.treatments);
  const addLead = useAppStore((s) => s.addLead);
  const updateLead = useAppStore((s) => s.updateLead);
  const moveLeadStage = useAppStore((s) => s.moveLeadStage);
  const deleteLead = useAppStore((s) => s.deleteLead);
  const addLeadNote = useAppStore((s) => s.addLeadNote);
  const convertLeadToPatient = useAppStore((s) => s.convertLeadToPatient);
  const can = useAppStore((s) => s.can);

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 220);
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');

  // Drag state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  // View / Edit / Create Lead Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view'>('create');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(EMPTY_LEAD);
  const [noteInput, setNoteInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new' && can('leads', 'create')) {
      openCreateLead();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const activeLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  const owners = useMemo(
    () => Array.from(new Set(['Unassigned', ...DEMO_USERS.map((u) => u.name)])),
    []
  );

  const filteredLeads = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return leads.filter((l) => {
      if (q) {
        const hay = `${l.name} ${l.email} ${l.interestedTreatmentName} ${l.source} ${l.ownerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (sourceFilter !== 'ALL' && l.source !== sourceFilter) return false;
      if (stageFilter !== 'ALL' && l.stage !== stageFilter) return false;
      if (ownerFilter !== 'ALL' && l.ownerName !== ownerFilter) return false;
      return true;
    });
  }, [leads, debouncedSearch, sourceFilter, stageFilter, ownerFilter]);

  const openCreateLead = () => {
    setDrawerMode('create');
    setSelectedLeadId(null);
    setForm({ ...EMPTY_LEAD, interestedTreatmentId: treatments[0]?.id ?? 'tr-1' });
    setDrawerOpen(true);
  };

  const openLeadDetail = (lead: Lead) => {
    setDrawerMode('view');
    setSelectedLeadId(lead.id);
    setForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      state: lead.state,
      source: lead.source,
      interestedTreatmentId: lead.interestedTreatmentId,
      stage: lead.stage,
      score: lead.score,
      estimatedValue: lead.estimatedValue,
      ownerName: lead.ownerName,
    });
    setDrawerOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.includes('@')) return;
    const tr = treatments.find((t) => t.id === form.interestedTreatmentId);
    const payload = {
      ...form,
      interestedTreatmentName: tr?.name ?? 'Custom Protocol',
      ownerInitials: form.ownerName === 'Unassigned' ? 'UN' : getOwnerInitials(form.ownerName),
    };

    if (drawerMode === 'create') {
      addLead(payload);
      setDrawerOpen(false);
    } else if (selectedLeadId) {
      updateLead(selectedLeadId, payload);
    }
  };

  const handleConvert = (lead: Lead) => {
    const patient = convertLeadToPatient(lead.id);
    if (patient) {
      setDrawerOpen(false);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId || !noteInput.trim()) return;
    addLeadNote(selectedLeadId, noteInput.trim());
    setNoteInput('');
  };

  const tableColumns: ColumnDef<Lead>[] = [
    {
      key: 'name',
      header: 'Lead',
      sortable: true,
      sortValue: (l) => l.name,
      render: (l) => (
        <div>
          <div className="font-medium text-[var(--text)]">{l.name}</div>
          <div className="text-xs text-[var(--muted)]">{l.email}</div>
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      sortable: true,
      sortValue: (l) => l.source,
      render: (l) => <span className="text-xs font-medium">{l.source}</span>,
    },
    {
      key: 'treatment',
      header: 'Interested Treatment',
      render: (l) => (
        <span className="text-xs text-[var(--text)] block max-w-[200px] truncate">
          {l.interestedTreatmentName}
        </span>
      ),
    },
    {
      key: 'stage',
      header: 'Stage',
      sortable: true,
      sortValue: (l) => l.stage,
      render: (l) => <Badge variant={getStatusBadgeVariant(l.stage)}>{l.stage}</Badge>,
    },
    {
      key: 'score',
      header: 'Score',
      sortable: true,
      align: 'right',
      sortValue: (l) => l.score,
      render: (l) => (
        <span className="font-semibold tabular-nums text-[#F5A623]">{l.score}/100</span>
      ),
    },
    {
      key: 'value',
      header: 'Est. Value',
      sortable: true,
      align: 'right',
      sortValue: (l) => l.estimatedValue,
      render: (l) => (
        <span className="font-semibold tabular-nums">{formatCurrency(l.estimatedValue)}</span>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (l) => (
        <div className="flex items-center gap-2">
          <Avatar name={l.ownerName} initials={l.ownerInitials} size="xs" />
          <span className="text-xs text-[var(--muted)] whitespace-nowrap">{l.ownerName}</span>
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)]">
            Leads & Acquisition Pipeline
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Drag prospective telehealth members across consultation stages or convert directly to active patients.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Tabs
            variant="segmented"
            layoutId="leads-view-toggle"
            activeTab={viewMode}
            onChange={(id) => setViewMode(id as 'kanban' | 'table')}
            tabs={[
              { id: 'kanban', label: 'Pipeline', icon: <Kanban className="w-3.5 h-3.5" /> },
              { id: 'table', label: 'Table', icon: <TableIcon className="w-3.5 h-3.5" /> },
            ]}
          />
          {can('leads', 'create') && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={openCreateLead}
            >
              Add Lead
            </Button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search leads by name, email, or treatment..."
          className="w-full sm:w-72"
        />
        <select
          aria-label="Filter by source"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All Sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by owner"
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
        >
          <option value="ALL">All Owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        {viewMode === 'table' && (
          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-xs text-[var(--text)]"
          >
            <option value="ALL">All Stages</option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Kanban Pipeline View */}
      {viewMode === 'kanban' ? (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {STAGES.map((st) => (
              <Skeleton key={st} className="h-[460px] w-full" />
            ))}
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
            {STAGES.map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.stage === stage);
              const totalVal = stageLeads.reduce((sum, l) => sum + l.estimatedValue, 0);
              const isDropTarget = dragOverStage === stage;

              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (can('leads', 'edit')) setDragOverStage(stage);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverStage(null);
                    if (draggedId && can('leads', 'edit')) {
                      moveLeadStage(draggedId, stage);
                    }
                    setDraggedId(null);
                  }}
                  className={cn(
                    'w-[295px] shrink-0 rounded-[16px] bg-[var(--surface)] border transition-colors flex flex-col max-h-[72vh]',
                    isDropTarget
                      ? 'border-[#F5A623] bg-[#F5A623]/6'
                      : 'border-[var(--border)]'
                  )}
                >
                  {/* Column Header */}
                  <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-semibold text-[var(--text)] truncate">
                          {stage}
                        </h3>
                        <span className="text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                          {stageLeads.length}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#F5A623] font-medium tabular-nums mt-0.5">
                        {formatCurrency(totalVal)}
                      </div>
                    </div>
                  </div>

                  {/* Cards */}
                  <div className="p-3 space-y-3 overflow-y-auto flex-1">
                    {stageLeads.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--border)] rounded-[12px]">
                        Drop leads here
                      </div>
                    ) : (
                      stageLeads.map((lead) => (
                        <div
                          key={lead.id}
                          draggable={can('leads', 'edit')}
                          onDragStart={() => setDraggedId(lead.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverStage(null);
                          }}
                          onClick={() => openLeadDetail(lead)}
                          className={cn(
                            'rounded-[12px] bg-[var(--elevated)]/70 border border-[var(--border)] p-3.5 cursor-pointer card-gold-hover space-y-2.5',
                            draggedId === lead.id && 'opacity-50'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[var(--text)] truncate">
                                {lead.name}
                              </div>
                              <div className="text-[11px] text-[var(--muted)]">
                                {lead.source} · {lead.state}
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#F5A623] tabular-nums shrink-0">
                              {formatCurrency(lead.estimatedValue)}
                            </span>
                          </div>

                          <div className="text-xs text-[var(--text)]/90 truncate">
                            {lead.interestedTreatmentName}
                          </div>

                          {/* Score Progress */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[var(--muted)]">Intent Score</span>
                              <span className="font-semibold tabular-nums text-[var(--text)]">
                                {lead.score}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[var(--surface)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gold-gradient"
                                style={{ width: `${lead.score}%` }}
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <Avatar name={lead.ownerName} initials={lead.ownerInitials} size="xs" />
                              <span className="text-[11px] text-[var(--muted)] truncate max-w-[115px]">
                                {lead.ownerName}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)] tabular-nums">
                              <Clock className="w-3 h-3" />
                              {lead.daysInStage}d
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <DataTable
          data={filteredLeads}
          columns={tableColumns}
          loading={loading}
          onRowClick={openLeadDetail}
          emptyTitle="No leads found"
          emptyDescription="Adjust your search or add a new prospective patient lead."
          emptyActionLabel={can('leads', 'create') ? 'Add Lead' : undefined}
          onEmptyAction={can('leads', 'create') ? openCreateLead : undefined}
        />
      )}

      {/* Lead Create / Detail Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width="lg"
        title={drawerMode === 'create' ? 'Create New Lead' : activeLead?.name || 'Lead Details'}
        subtitle={
          drawerMode === 'create'
            ? 'Capture inbound assessment or partner referral'
            : activeLead
            ? `${activeLead.id} · Captured ${formatRelativeTime(activeLead.createdAt)}`
            : ''
        }
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {drawerMode === 'view' && activeLead && can('leads', 'delete') && (
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => setDeleteTarget(activeLead)}
                >
                  Delete
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              {drawerMode === 'view' &&
                activeLead &&
                activeLead.stage !== 'Converted' &&
                can('patients', 'create') && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                    onClick={() => handleConvert(activeLead)}
                  >
                    Convert to Patient
                  </Button>
                )}
              <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-6">
          <form onSubmit={handleSaveLead} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Full Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Genevieve Mercer"
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Phone
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Pipeline Stage
                </label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value as LeadStage })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Source
                </label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Interested Treatment
                </label>
                <select
                  value={form.interestedTreatmentId}
                  onChange={(e) => {
                    const tr = treatments.find((t) => t.id === e.target.value);
                    setForm({
                      ...form,
                      interestedTreatmentId: e.target.value,
                      estimatedValue: tr ? tr.quarterlyPrice : form.estimatedValue,
                    });
                  }}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {treatments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  State
                </label>
                <select
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {US_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Assigned Owner
                </label>
                <select
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {owners.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Lead Score (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.score}
                  onChange={(e) => setForm({ ...form, score: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Estimated Value ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.estimatedValue}
                  onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] tabular-nums"
                />
              </div>
            </div>

            {can('leads', drawerMode === 'create' ? 'create' : 'edit') && (
              <div className="flex justify-end">
                <Button type="submit" variant={drawerMode === 'create' ? 'primary' : 'secondary'} size="sm">
                  {drawerMode === 'create' ? 'Create Lead' : 'Save Lead Changes'}
                </Button>
              </div>
            )}
          </form>

          {drawerMode === 'view' && activeLead && (
            <>
              <div className="border-t border-[var(--border)] pt-5 space-y-3">
                <h4 className="font-serif-display text-base font-semibold text-[var(--text)]">
                  Concierge Notes ({activeLead.notes.length})
                </h4>
                {can('leads', 'edit') && (
                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add outreach note or follow-up detail..."
                      className="flex-1 h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                    />
                    <Button type="submit" variant="secondary" size="md" leftIcon={<Send className="w-3.5 h-3.5" />}>
                      Add
                    </Button>
                  </form>
                )}
                <div className="space-y-2.5">
                  {activeLead.notes.map((n) => (
                    <div
                      key={n.id}
                      className="p-3 rounded-[10px] bg-[var(--elevated)]/60 border border-[var(--border)] text-xs"
                    >
                      <div className="flex items-center justify-between text-[var(--muted)] mb-1">
                        <span className="font-semibold text-[var(--text)]">{n.author}</span>
                        <span>{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="text-[var(--text)]">{n.content}</p>
                    </div>
                  ))}
                </div>
              </div>

              {activeLead.activity.length > 0 && (
                <div className="border-t border-[var(--border)] pt-5 space-y-3">
                  <h4 className="font-serif-display text-base font-semibold text-[var(--text)]">
                    Activity Log
                  </h4>
                  <div className="space-y-3">
                    {activeLead.activity.map((a) => (
                      <div key={a.id} className="text-xs">
                        <div className="font-medium text-[var(--text)]">{a.title}</div>
                        <div className="text-[var(--muted)]">{a.description}</div>
                        <div className="text-[11px] text-[var(--muted)]/80 mt-0.5">
                          {a.actor} · {formatRelativeTime(a.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeLead.stage === 'Converted' && (
                <div className="p-4 rounded-[12px] bg-[#3DDC97]/10 border border-[#3DDC97]/30 flex items-center justify-between">
                  <div className="text-xs text-[#3DDC97] font-medium">
                    This lead has been converted to an active patient.
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/patients')}>
                    View Patients
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteLead(deleteTarget.id);
            setDrawerOpen(false);
          }
        }}
        title="Delete Lead?"
        description={`Remove ${deleteTarget?.name} from the leads pipeline?`}
        confirmLabel="Delete Lead"
      />
    </PageTransition>
  );
};
