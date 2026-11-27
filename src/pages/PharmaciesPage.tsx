import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Building2,
  Check,
  Clock,
  Edit3,
  GitBranch,
  Grid3X3,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useSimulatedLoading } from '../hooks/useSimulatedLoading';
import { US_STATES } from '../data/mockData';
import type { Pharmacy, PharmacyStatus, RoutingRule } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
import { Toggle } from '../components/ui/Toggle';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../utils/format';

export const PharmaciesPage: React.FC = () => {
  const navigate = useNavigate();
  const { loading } = useSimulatedLoading(500);

  const pharmacies = useAppStore((s) => s.pharmacies);
  const treatments = useAppStore((s) => s.treatments);
  const routingRules = useAppStore((s) => s.routingRules);
  const addPharmacy = useAppStore((s) => s.addPharmacy);
  const updatePharmacy = useAppStore((s) => s.updatePharmacy);
  const togglePharmacyState = useAppStore((s) => s.togglePharmacyState);
  const addRoutingRule = useAppStore((s) => s.addRoutingRule);
  const updateRoutingRule = useAppStore((s) => s.updateRoutingRule);
  const deleteRoutingRule = useAppStore((s) => s.deleteRoutingRule);
  const reorderRoutingRule = useAppStore((s) => s.reorderRoutingRule);
  const can = useAppStore((s) => s.can);

  const [activeTab, setActiveTab] = useState('directory');

  // Add/Edit Pharmacy Modal
  const [phModalOpen, setPhModalOpen] = useState(false);
  const [editingPhId, setEditingPhId] = useState<string | null>(null);
  const [phForm, setPhForm] = useState({
    name: '',
    code: '',
    contactName: '',
    email: '',
    phone: '',
    city: '',
    state: 'TX',
    status: 'Active' as PharmacyStatus,
    licensedStates: ['TX', 'FL', 'CA', 'NY'],
  });

  // Add Rule Modal
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    conditionState: 'TX',
    conditionTreatmentId: 'ALL',
    primaryPharmacyId: pharmacies[0]?.id ?? 'ph-1',
    fallbackPharmacyId: pharmacies[1]?.id ?? 'ph-2',
    active: true,
  });

  // Route Simulator State
  const [simState, setSimState] = useState('TX');
  const [simTreatmentId, setSimTreatmentId] = useState(treatments[0]?.id ?? 'tr-1');

  // Matrix Region Filter
  const [matrixRegion, setMatrixRegion] = useState<'ALL' | 'West' | 'Midwest' | 'South' | 'Northeast'>('South');

  const sortedRules = useMemo(
    () => [...routingRules].sort((a, b) => a.priority - b.priority),
    [routingRules]
  );

  const simulatedMatch = useMemo(() => {
    const matchedRule = sortedRules.find((r) => {
      if (!r.active) return false;
      const stateMatch = r.conditionState === 'ALL' || r.conditionState === simState;
      const trMatch =
        r.conditionTreatmentId === 'ALL' || r.conditionTreatmentId === simTreatmentId;
      return stateMatch && trMatch;
    });
    if (!matchedRule) return null;
    const primary = pharmacies.find((p) => p.id === matchedRule.primaryPharmacyId);
    const fallback = pharmacies.find((p) => p.id === matchedRule.fallbackPharmacyId);
    return { rule: matchedRule, primary, fallback };
  }, [sortedRules, simState, simTreatmentId, pharmacies]);

  const openCreatePharmacy = () => {
    setEditingPhId(null);
    setPhForm({
      name: '',
      code: '',
      contactName: '',
      email: '',
      phone: '',
      city: '',
      state: 'TX',
      status: 'Active',
      licensedStates: ['TX', 'FL', 'CA', 'NY'],
    });
    setPhModalOpen(true);
  };

  const openEditPharmacy = (ph: Pharmacy) => {
    setEditingPhId(ph.id);
    setPhForm({
      name: ph.name,
      code: ph.code,
      contactName: ph.contactName,
      email: ph.email,
      phone: ph.phone,
      city: ph.city,
      state: ph.state,
      status: ph.status,
      licensedStates: ph.licensedStates,
    });
    setPhModalOpen(true);
  };

  const handleSavePharmacy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phForm.name.trim()) return;
    if (editingPhId) {
      updatePharmacy(editingPhId, phForm);
    } else {
      addPharmacy(phForm);
    }
    setPhModalOpen(false);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleForm.name.trim()) return;
    addRoutingRule(ruleForm);
    setRuleModalOpen(false);
    setRuleForm({
      name: '',
      conditionState: 'TX',
      conditionTreatmentId: 'ALL',
      primaryPharmacyId: pharmacies[0]?.id ?? 'ph-1',
      fallbackPharmacyId: pharmacies[1]?.id ?? 'ph-2',
      active: true,
    });
  };

  const matrixStates = useMemo(
    () =>
      matrixRegion === 'ALL'
        ? US_STATES
        : US_STATES.filter((s) => s.region === matrixRegion),
    [matrixRegion]
  );

  const getPharmacyName = (id: string) =>
    pharmacies.find((p) => p.id === id)?.name ?? id;

  const getTreatmentName = (id: string) =>
    id === 'ALL'
      ? 'Any Treatment'
      : treatments.find((t) => t.id === id)?.name ?? id;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)]">
            Pharmacy Fulfillment Network
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage 503A/503B compounding partners, intelligent order routing rules, and state licensure coverage.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {can('pharmacies', 'create') && activeTab === 'routing' && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setRuleModalOpen(true)}
            >
              Add Routing Rule
            </Button>
          )}
          {can('pharmacies', 'create') && activeTab !== 'routing' && (
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={openCreatePharmacy}
            >
              Add Pharmacy
            </Button>
          )}
        </div>
      </div>

      <Tabs
        layoutId="pharmacies-tabs"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          {
            id: 'directory',
            label: 'Partner Directory',
            count: pharmacies.length,
            icon: <Building2 className="w-4 h-4" />,
          },
          {
            id: 'routing',
            label: 'Routing Rules',
            count: routingRules.length,
            icon: <GitBranch className="w-4 h-4" />,
          },
          {
            id: 'matrix',
            label: 'State Availability Matrix',
            icon: <Grid3X3 className="w-4 h-4" />,
          },
        ]}
      />

      {/* Tab 1: Directory */}
      {activeTab === 'directory' && (
        loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {pharmacies.map((ph) => (
              <Card
                key={ph.id}
                hoverable
                onClick={() => navigate(`/pharmacies/${ph.id}`)}
                className="flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-[#F5A623]">{ph.code}</span>
                      <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] truncate mt-0.5">
                        {ph.name}
                      </h3>
                      <div className="text-xs text-[var(--muted)] mt-0.5">
                        {ph.contactName} · {ph.city}, {ph.state}
                      </div>
                    </div>
                    <Badge variant={getStatusBadgeVariant(ph.status)}>{ph.status}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[var(--border)]">
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Orders</div>
                    <div className="font-serif-display text-xl font-semibold tabular-nums mt-0.5">
                      {ph.ordersHandled.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Avg SLA</div>
                    <div
                      className={cn(
                        'font-serif-display text-xl font-semibold tabular-nums mt-0.5',
                        ph.avgFulfillmentHours > 24 ? 'text-[#FF5C6C]' : 'text-[#3DDC97]'
                      )}
                    >
                      {ph.avgFulfillmentHours}h
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">States</div>
                    <div className="font-serif-display text-xl font-semibold tabular-nums mt-0.5">
                      {ph.licensedStates.length}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#F5A623]" />
                    {ph.onTimeRate}% on-time delivery
                  </span>
                  {can('pharmacies', 'edit') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditPharmacy(ph);
                      }}
                      className="inline-flex items-center gap-1 text-[#F5A623] hover:underline cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      Edit
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Tab 2: Visual Routing Rules Engine */}
      {activeTab === 'routing' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-3">
            {sortedRules.map((rule: RoutingRule, idx) => (
              <Card key={rule.id} padding="sm" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-gold-gradient text-[#16120B] text-xs font-bold flex items-center justify-center tabular-nums">
                      {rule.priority}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text)]">{rule.name}</div>
                      <div className="text-[11px] text-[var(--muted)]">
                        Evaluated in priority order #{rule.priority}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Toggle
                      size="sm"
                      checked={rule.active}
                      disabled={!can('pharmacies', 'edit')}
                      onChange={(active) => updateRoutingRule(rule.id, { active })}
                    />
                    {can('pharmacies', 'edit') && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderRoutingRule(rule.id, 'up')}
                          aria-label="Move rule up"
                          className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedRules.length - 1}
                          onClick={() => reorderRoutingRule(rule.id, 'down')}
                          aria-label="Move rule down"
                          className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRoutingRule(rule.id)}
                          aria-label="Delete rule"
                          className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[#FF5C6C] hover:bg-[#FF5C6C]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Visual Logic Strip */}
                <div className="flex flex-wrap items-center gap-2 text-xs p-3 rounded-[10px] bg-[var(--elevated)]/65 border border-[var(--border)]">
                  <span className="font-semibold text-[#F5A623]">IF</span>
                  <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
                    State = <strong>{rule.conditionState}</strong>
                  </span>
                  <span className="font-semibold text-[var(--muted)]">AND</span>
                  <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
                    Treatment = <strong>{getTreatmentName(rule.conditionTreatmentId)}</strong>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#F5A623]" />
                  <span className="px-2 py-1 rounded-md bg-[#3DDC97]/12 text-[#3DDC97] border border-[#3DDC97]/25 font-medium">
                    Route: {getPharmacyName(rule.primaryPharmacyId)}
                  </span>
                  <span className="text-[var(--muted)]">Fallback:</span>
                  <span className="px-2 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)]">
                    {getPharmacyName(rule.fallbackPharmacyId)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          {/* Live Routing Simulator */}
          <Card className="xl:col-span-4 border-[#F5A623]/40 h-fit space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5A623]">
                <Sparkles className="w-3.5 h-3.5" />
                Routing Engine Simulator
              </div>
              <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] mt-1">
                Test Order Dispatch
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Preview which pharmacy receives an incoming prescription.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[var(--muted)] mb-1">Patient State</label>
                <select
                  value={simState}
                  onChange={(e) => setSimState(e.target.value)}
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
                <label className="block text-xs text-[var(--muted)] mb-1">Treatment Protocol</label>
                <select
                  value={simTreatmentId}
                  onChange={(e) => setSimTreatmentId(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
                >
                  {treatments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-[var(--elevated)]/80 border border-[var(--border)] space-y-2.5 text-xs">
              {simulatedMatch ? (
                <>
                  <div className="text-[var(--muted)]">
                    Matched Rule #{simulatedMatch.rule.priority}:{' '}
                    <strong className="text-[var(--text)]">{simulatedMatch.rule.name}</strong>
                  </div>
                  <div className="pt-2 border-t border-[var(--border)]">
                    <div className="text-[11px] text-[var(--muted)]">Primary Fulfillment</div>
                    <div className="text-sm font-semibold text-[#3DDC97] mt-0.5">
                      {simulatedMatch.primary?.name}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Automatic Failover</div>
                    <div className="text-sm font-medium text-[var(--text)] mt-0.5">
                      {simulatedMatch.fallback?.name}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-[#FF5C6C]">
                  No active routing rule matched this combination.
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 3: State Availability Matrix */}
      {activeTab === 'matrix' && (
        <Card padding="none">
          <div className="p-5 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Interactive State Licensure Matrix
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Click any cell to enable or disable pharmacy fulfillment in that state
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['South', 'West', 'Northeast', 'Midwest', 'ALL'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setMatrixRegion(reg)}
                  className={cn(
                    'px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer transition-colors',
                    matrixRegion === reg
                      ? 'bg-gold-gradient text-[#16120B]'
                      : 'bg-[var(--elevated)] text-[var(--muted)] hover:text-[var(--text)]'
                  )}
                >
                  {reg === 'ALL' ? 'All 50 States' : reg}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--elevated)]/50 border-b border-[var(--border)]">
                  <th className="sticky left-0 z-10 bg-[var(--surface)] px-4 py-3 text-left font-semibold text-[var(--text)] min-w-[220px] border-r border-[var(--border)]">
                    Pharmacy Partner
                  </th>
                  {matrixStates.map((st) => (
                    <th
                      key={st.code}
                      title={st.name}
                      className="px-2 py-3 text-center font-semibold text-[var(--muted)] min-w-[44px]"
                    >
                      {st.code}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {pharmacies.map((ph) => (
                  <tr key={ph.id} className="hover:bg-[var(--elevated)]/40">
                    <td className="sticky left-0 z-10 bg-[var(--surface)] px-4 py-3 font-medium text-[var(--text)] border-r border-[var(--border)]">
                      <div className="truncate max-w-[200px]">{ph.name}</div>
                      <div className="text-[10px] text-[var(--muted)] tabular-nums">
                        {ph.licensedStates.length} licensed states
                      </div>
                    </td>
                    {matrixStates.map((st) => {
                      const active = ph.licensedStates.includes(st.code);
                      return (
                        <td key={st.code} className="p-1.5 text-center">
                          <button
                            type="button"
                            disabled={!can('pharmacies', 'edit')}
                            onClick={() => togglePharmacyState(ph.id, st.code)}
                            aria-label={`${ph.name} ${st.code} ${active ? 'licensed' : 'not licensed'}`}
                            className={cn(
                              'w-8 h-8 rounded-[8px] inline-flex items-center justify-center transition-all cursor-pointer disabled:cursor-default',
                              active
                                ? 'bg-[#F5A623]/20 text-[#F5A623] border border-[#F5A623]/50 hover:bg-[#F5A623]/30'
                                : 'bg-[var(--elevated)]/60 text-transparent border border-[var(--border)] hover:border-[#F5A623]/40'
                            )}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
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

      {/* Add/Edit Pharmacy Modal */}
      <Modal
        open={phModalOpen}
        onClose={() => setPhModalOpen(false)}
        title={editingPhId ? 'Edit Pharmacy Partner' : 'Onboard Pharmacy Partner'}
        subtitle="Configure contact details, home state, and operational status"
      >
        <form onSubmit={handleSavePharmacy} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[var(--muted)] mb-1">Pharmacy Name *</label>
              <input
                required
                value={phForm.name}
                onChange={(e) => setPhForm({ ...phForm, name: e.target.value })}
                placeholder="Aurelia Compounding Pharmacy"
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Partner Code *</label>
              <input
                required
                value={phForm.code}
                onChange={(e) => setPhForm({ ...phForm, code: e.target.value.toUpperCase() })}
                placeholder="AUR-FL"
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm font-mono text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Status</label>
              <select
                value={phForm.status}
                onChange={(e) => setPhForm({ ...phForm, status: e.target.value as PharmacyStatus })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                <option value="Active">Active</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Low Activity">Low Activity</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Primary Pharmacist / Contact</label>
              <input
                value={phForm.contactName}
                onChange={(e) => setPhForm({ ...phForm, contactName: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Phone</label>
              <input
                value={phForm.phone}
                onChange={(e) => setPhForm({ ...phForm, phone: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[var(--muted)] mb-1">Operations Email</label>
              <input
                type="email"
                value={phForm.email}
                onChange={(e) => setPhForm({ ...phForm, email: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">City</label>
              <input
                value={phForm.city}
                onChange={(e) => setPhForm({ ...phForm, city: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Home State</label>
              <select
                value={phForm.state}
                onChange={(e) => setPhForm({ ...phForm, state: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border)]">
            <Button variant="secondary" onClick={() => setPhModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingPhId ? 'Save Pharmacy' : 'Create Pharmacy'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Routing Rule Modal */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title="Create Pharmacy Routing Rule"
        subtitle="Define automatic dispatch conditions and failover pharmacy"
      >
        <form onSubmit={handleSaveRule} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--muted)] mb-1">Rule Name *</label>
            <input
              required
              value={ruleForm.name}
              onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
              placeholder="e.g. Florida Semaglutide Direct"
              className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">IF State =</label>
              <select
                value={ruleForm.conditionState}
                onChange={(e) => setRuleForm({ ...ruleForm, conditionState: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                <option value="ALL">Any State (ALL)</option>
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">AND Treatment =</label>
              <select
                value={ruleForm.conditionTreatmentId}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, conditionTreatmentId: e.target.value })
                }
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                <option value="ALL">Any Treatment (ALL)</option>
                {treatments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Route To Primary</label>
              <select
                value={ruleForm.primaryPharmacyId}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, primaryPharmacyId: e.target.value })
                }
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[var(--muted)] mb-1">Fallback Pharmacy</label>
              <select
                value={ruleForm.fallbackPharmacyId}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, fallbackPharmacyId: e.target.value })
                }
                className="w-full h-10 px-3 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              >
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-[var(--border)]">
            <Button variant="secondary" onClick={() => setRuleModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add Rule
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
};
