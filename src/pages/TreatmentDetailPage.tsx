import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  GripVertical,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ALL_STATE_CODES, US_STATES } from '../data/mockData';
import type { Medication, Treatment, TreatmentCategory, TreatmentVariant } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { Toggle } from '../components/ui/Toggle';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { calculateTreatmentMargin, cn, formatCurrency } from '../utils/format';
import { Select } from '../components/ui/Select';

const CATEGORIES: TreatmentCategory[] = [
  'Weight Management',
  'Hormone Therapy',
  'Dermatology',
  'Sexual Wellness',
  'Hair Restoration',
  'Longevity',
];

const MED_FORMS: Medication['form'][] = [
  'Injectable',
  'Oral Capsule',
  'Topical Cream',
  'Sublingual Troche',
  'Oral Tablet',
];

type TreatmentDraft = Omit<Treatment, 'id' | 'activePatientCount' | 'monthlyRevenue'>;

function draftFromTreatment(existing: Treatment): TreatmentDraft {
  return {
    name: existing.name,
    slug: existing.slug,
    category: existing.category,
    description: existing.description,
    shortDescription: existing.shortDescription ?? '',
    imageUrl: existing.imageUrl ?? '',
    basePrice: existing.basePrice ?? existing.monthlyPrice,
    active: existing.active,
    medications: existing.medications,
    variants: existing.variants,
    monthlyPrice: existing.monthlyPrice,
    quarterlyPrice: existing.quarterlyPrice,
    consultationCost: existing.consultationCost,
    partnerPrice: existing.partnerPrice,
    markupType: existing.markupType,
    markupValue: existing.markupValue,
    assignedPharmacyIds: existing.assignedPharmacyIds,
    availableStates: existing.availableStates,
    heroshipOfferId: existing.heroshipOfferId ?? null,
    heroshipProductId: existing.heroshipProductId ?? null,
    heroshipPharmacyId: existing.heroshipPharmacyId ?? null,
    heroshipPharmacyName: existing.heroshipPharmacyName ?? null,
    heroshipClinicPrice: existing.heroshipClinicPrice ?? null,
    heroshipSyncedAt: existing.heroshipSyncedAt ?? null,
  };
}

const EMPTY_DRAFT: TreatmentDraft = {
  name: '',
  slug: '',
  category: 'Weight Management',
  description: '',
  shortDescription: '',
  imageUrl: '',
  basePrice: 299,
  active: true,
  medications: [
    {
      id: `med-${Date.now()}`,
      name: '',
      dosage: '',
      form: 'Injectable',
      strength: '',
      medicationCost: 75,
    },
  ],
  variants: [
    {
      id: `var-${Date.now()}`,
      label: 'Standard Clinical Tier',
      dosageTier: 'Tier 1',
      priceDelta: 0,
      sku: `BCM-NEW-${Date.now()}`,
    },
  ],
  monthlyPrice: 299,
  quarterlyPrice: 799,
  consultationCost: 40,
  partnerPrice: 235,
  markupType: 'percentage',
  markupValue: 100,
  assignedPharmacyIds: [],
  availableStates: ['CA', 'TX', 'FL', 'NY', 'CO', 'AZ', 'WA', 'MA', 'IL', 'GA'],
};

export const TreatmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const treatments = useAppStore((s) => s.treatments);
  const treatmentsLoading = useAppStore((s) => s.treatmentsLoading);
  const pharmacies = useAppStore((s) => s.pharmacies);
  const fetchTreatments = useAppStore((s) => s.fetchTreatments);
  const addTreatment = useAppStore((s) => s.addTreatment);
  const updateTreatment = useAppStore((s) => s.updateTreatment);
  const deleteTreatment = useAppStore((s) => s.deleteTreatment);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);

  const existing = !isNew ? treatments.find((t) => t.id === id) : undefined;

  const [activeTab, setActiveTab] = useState('basics');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [draggedPhId, setDraggedPhId] = useState<string | null>(null);
  const [hydratedId, setHydratedId] = useState<string | null>(existing?.id ?? null);

  const [draft, setDraft] = useState<TreatmentDraft>(() =>
    existing ? draftFromTreatment(existing) : EMPTY_DRAFT
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew) void fetchTreatments();
  }, [fetchTreatments, authMode, isNew]);

  useEffect(() => {
    if (!existing || hydratedId === existing.id) return;
    setDraft(draftFromTreatment(existing));
    setHydratedId(existing.id);
  }, [existing, hydratedId]);

  const medCostTotal = useMemo(
    () => draft.medications.reduce((sum, m) => sum + Number(m.medicationCost || 0), 0),
    [draft.medications]
  );

  const liveMargin = useMemo(
    () =>
      calculateTreatmentMargin({
        monthlyPrice: draft.monthlyPrice,
        medicationCostTotal: medCostTotal,
        consultationCost: draft.consultationCost,
        markupType: draft.markupType,
        markupValue: draft.markupValue,
      }),
    [draft.monthlyPrice, medCostTotal, draft.consultationCost, draft.markupType, draft.markupValue]
  );

  const quarterlyGrossProfit = draft.quarterlyPrice - (medCostTotal * 3 + draft.consultationCost);
  const quarterlyMarginPct =
    draft.quarterlyPrice > 0 ? (quarterlyGrossProfit / draft.quarterlyPrice) * 100 : 0;

  const handleSave = async () => {
    if (!draft.name.trim()) return;
    if (!isNew && !existing) return;
    const payload = {
      ...draft,
      slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      basePrice: draft.basePrice ?? draft.monthlyPrice,
      // Strip client-only temp ids so API can mint UUIDs
      medications: draft.medications.map(({ name, dosage, form, strength, medicationCost }) => ({
        name,
        dosage,
        form,
        strength,
        medicationCost,
      })),
      variants: draft.variants.map(({ label, dosageTier, priceDelta, sku }) => ({
        label,
        dosageTier,
        priceDelta,
        sku,
      })),
    };
    setSaving(true);
    try {
      if (isNew) {
        const created = await addTreatment(payload as Omit<Treatment, 'id' | 'activePatientCount' | 'monthlyRevenue'>);
        navigate(`/treatments/${created.id}`, { replace: true });
      } else if (existing) {
        await updateTreatment(existing.id, payload as Partial<Treatment>);
      }
    } catch {
      // toast in store
    } finally {
      setSaving(false);
    }
  };

  // Medication helpers
  const addMedicationRow = () => {
    setDraft((d) => ({
      ...d,
      medications: [
        ...d.medications,
        {
          id: `med-${Date.now()}`,
          name: '',
          dosage: '',
          form: 'Oral Capsule',
          strength: '',
          medicationCost: 30,
        },
      ],
    }));
  };

  const updateMedicationRow = (medId: string, patch: Partial<Medication>) => {
    setDraft((d) => ({
      ...d,
      medications: d.medications.map((m) => (m.id === medId ? { ...m, ...patch } : m)),
    }));
  };

  const removeMedicationRow = (medId: string) => {
    setDraft((d) => ({
      ...d,
      medications: d.medications.filter((m) => m.id !== medId),
    }));
  };

  // Variant helpers
  const addVariantRow = () => {
    setDraft((d) => ({
      ...d,
      variants: [
        ...d.variants,
        {
          id: `var-${Date.now()}`,
          label: '',
          dosageTier: `Tier ${d.variants.length + 1}`,
          priceDelta: 0,
          sku: `BCM-${d.variants.length + 1}`,
        },
      ],
    }));
  };

  const updateVariantRow = (varId: string, patch: Partial<TreatmentVariant>) => {
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v) => (v.id === varId ? { ...v, ...patch } : v)),
    }));
  };

  const removeVariantRow = (varId: string) => {
    setDraft((d) => ({
      ...d,
      variants: d.variants.filter((v) => v.id !== varId),
    }));
  };

  // Pharmacy Priority helpers
  const togglePharmacyAssigned = (phId: string) => {
    setDraft((d) => {
      const exists = d.assignedPharmacyIds.includes(phId);
      return {
        ...d,
        assignedPharmacyIds: exists
          ? d.assignedPharmacyIds.filter((x) => x !== phId)
          : [...d.assignedPharmacyIds, phId],
      };
    });
  };

  const movePharmacyPriority = (phId: string, dir: 'up' | 'down') => {
    setDraft((d) => {
      const list = [...d.assignedPharmacyIds];
      const idx = list.indexOf(phId);
      const swap = dir === 'up' ? idx - 1 : idx + 1;
      if (idx === -1 || swap < 0 || swap >= list.length) return d;
      [list[idx], list[swap]] = [list[swap], list[idx]];
      return { ...d, assignedPharmacyIds: list };
    });
  };

  const dropPharmacyOn = (targetPhId: string) => {
    if (!draggedPhId || draggedPhId === targetPhId) return;
    setDraft((d) => {
      const list = [...d.assignedPharmacyIds];
      const fromIdx = list.indexOf(draggedPhId);
      const toIdx = list.indexOf(targetPhId);
      if (fromIdx === -1 || toIdx === -1) return d;
      list.splice(fromIdx, 1);
      list.splice(toIdx, 0, draggedPhId);
      return { ...d, assignedPharmacyIds: list };
    });
    setDraggedPhId(null);
  };

  // State availability helpers
  const toggleState = (code: string) => {
    setDraft((d) => {
      const has = d.availableStates.includes(code);
      return {
        ...d,
        availableStates: has
          ? d.availableStates.filter((s) => s !== code)
          : [...d.availableStates, code],
      };
    });
  };

  const visibleStates =
    regionFilter === 'ALL'
      ? US_STATES
      : US_STATES.filter((s) => s.region === regionFilter);

  const canEdit = can('treatments', isNew ? 'create' : 'edit');

  if (!isNew && !existing) {
    return (
      <PageTransition className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/treatments')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Treatments Catalog
        </button>
        <p className="text-sm text-[var(--muted)]">
          {treatmentsLoading ? 'Loading treatment…' : 'Treatment not found.'}
        </p>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/treatments')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Treatments Catalog
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
              {isNew ? 'Create Clinical Treatment' : draft.name || 'Treatment Editor'}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {draft.category} · {draft.medications.length} medication(s) · {draft.availableStates.length} states enabled
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isNew && existing && can('treatments', 'delete') && (
              <Button
                variant="danger"
                size="md"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </Button>
            )}
            {canEdit && (
              <Button
                variant="primary"
                size="md"
                leftIcon={<Save className="w-4 h-4" />}
                onClick={() => void handleSave()}
                loading={saving}
              >
                {isNew ? 'Publish Treatment' : 'Save Changes'}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Tabs
        layoutId="treatment-editor-tabs"
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'basics', label: 'Basics' },
          { id: 'medications', label: 'Medications', count: draft.medications.length },
          { id: 'variants', label: 'Variations', count: draft.variants.length },
          { id: 'pricing', label: 'Pricing & Margin' },
          { id: 'pharmacies', label: 'Pharmacy Priority', count: draft.assignedPharmacyIds.length },
          { id: 'states', label: 'State Availability', count: draft.availableStates.length },
        ]}
      />

      {/* a) Basics */}
      {activeTab === 'basics' && (
        <Card className="max-w-3xl space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Product Name *
              </label>
              <input
                value={draft.name}
                disabled={!canEdit}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. GLP-1 Metabolic Sculpt (Tirzepatide)"
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Category
              </label>
              <Select
                value={draft.category}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft({ ...draft, category: e.target.value as TreatmentCategory })
                }
                size="lg"
                className="w-full"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-end pb-2">
              <Toggle
                checked={draft.active}
                disabled={!canEdit}
                onChange={(active) => setDraft({ ...draft, active })}
                label={draft.active ? 'Published & Active' : 'Paused / Draft'}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Product Image URL
              </label>
              <input
                value={draft.imageUrl ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                placeholder="https://cdn.example.com/products/glp1.jpg"
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Base price (before affiliate markup)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={draft.basePrice ?? draft.monthlyPrice}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    basePrice: Number(e.target.value),
                    monthlyPrice: Number(e.target.value),
                  })
                }
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Short Description
              </label>
              <input
                value={draft.shortDescription ?? ''}
                disabled={!canEdit}
                onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
                placeholder="One-line storefront blurb"
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Full Description
              </label>
              <textarea
                rows={4}
                disabled={!canEdit}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Describe therapeutic mechanism, patient profile, and expected clinical outcomes..."
                className="w-full p-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)]"
              />
            </div>

            {draft.heroshipOfferId && (
              <div className="sm:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--elevated)]/50 p-4">
                <div className="text-xs font-semibold tracking-wide text-[#F5A623] uppercase">
                  Heroship linkage
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Offer ID</div>
                    <div className="font-mono text-xs break-all text-[var(--text)]">
                      {draft.heroshipOfferId}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Pharmacy</div>
                    <div className="text-[var(--text)]">
                      {draft.heroshipPharmacyName || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Clinic price</div>
                    <div className="tabular-nums text-[var(--text)]">
                      {draft.heroshipClinicPrice != null
                        ? formatCurrency(draft.heroshipClinicPrice)
                        : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--muted)]">Product ID</div>
                    <div className="font-mono text-xs break-all text-[var(--text)]">
                      {draft.heroshipProductId || '—'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* b) Medications */}
      {activeTab === 'medications' && (
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                Compounded Medications & Active Ingredients
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Total monthly medication COGS:{' '}
                <strong className="text-[#F5A623] tabular-nums">{formatCurrency(medCostTotal)}</strong>
              </p>
            </div>
            {canEdit && (
              <Button variant="secondary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={addMedicationRow}>
                Add Medication
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {draft.medications.map((med, idx) => (
              <div
                key={med.id}
                className="p-4 rounded-lg bg-[var(--elevated)]/60 border border-[var(--border)] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-3">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">
                    Medication #{idx + 1} Name
                  </label>
                  <input
                    value={med.name}
                    disabled={!canEdit}
                    onChange={(e) => updateMedicationRow(med.id, { name: e.target.value })}
                    placeholder="Tirzepatide + B12"
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Dosage</label>
                  <input
                    value={med.dosage}
                    disabled={!canEdit}
                    onChange={(e) => updateMedicationRow(med.id, { dosage: e.target.value })}
                    placeholder="2.5mg Weekly"
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Form</label>
                  <Select
                    value={med.form}
                    disabled={!canEdit}
                    onChange={(e) =>
                      updateMedicationRow(med.id, { form: e.target.value as Medication['form'] })
                    }
                    size="sm"
                    className="w-full"
                  >
                    {MED_FORMS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Strength</label>
                  <input
                    value={med.strength}
                    disabled={!canEdit}
                    onChange={(e) => updateMedicationRow(med.id, { strength: e.target.value })}
                    placeholder="10mg/mL"
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Unit Cost ($)</label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEdit}
                    value={med.medicationCost}
                    onChange={(e) =>
                      updateMedicationRow(med.id, { medicationCost: Number(e.target.value) })
                    }
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] tabular-nums"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {canEdit && draft.medications.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMedicationRow(med.id)}
                      aria-label="Remove medication"
                      className="p-2 rounded-lg text-[var(--muted)] hover:text-[#FF5C6C] hover:bg-[#FF5C6C]/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* c) Variations */}
      {activeTab === 'variants' && (
        <Card className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                Dosage Tiers & Clinical Variations
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Configure titration tiers and optional price adjustments
              </p>
            </div>
            {canEdit && (
              <Button variant="secondary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={addVariantRow}>
                Add Variation
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {draft.variants.map((v) => (
              <div
                key={v.id}
                className="p-4 rounded-lg bg-[var(--elevated)]/60 border border-[var(--border)] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-4">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Variant Label</label>
                  <input
                    value={v.label}
                    disabled={!canEdit}
                    onChange={(e) => updateVariantRow(v.id, { label: e.target.value })}
                    placeholder="Core Maintenance (7.5mg)"
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Tier</label>
                  <input
                    value={v.dosageTier}
                    disabled={!canEdit}
                    onChange={(e) => updateVariantRow(v.id, { dosageTier: e.target.value })}
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">SKU Code</label>
                  <input
                    value={v.sku}
                    disabled={!canEdit}
                    onChange={(e) => updateVariantRow(v.id, { sku: e.target.value })}
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[var(--muted)] mb-1">Price Delta ($)</label>
                  <input
                    type="number"
                    disabled={!canEdit}
                    value={v.priceDelta}
                    onChange={(e) => updateVariantRow(v.id, { priceDelta: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs tabular-nums text-[var(--text)]"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {canEdit && draft.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVariantRow(v.id)}
                      aria-label="Remove variant"
                      className="p-2 rounded-lg text-[var(--muted)] hover:text-[#FF5C6C] hover:bg-[#FF5C6C]/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* d) Pricing & LIVE Profit Margin Calculator */}
      {activeTab === 'pricing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-5">
            <h3 className="text-lg font-semibold text-[var(--text)]">
              Subscription & Partner Pricing
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Monthly Retail Price ($)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={draft.monthlyPrice}
                  onChange={(e) => setDraft({ ...draft, monthlyPrice: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm font-semibold tabular-nums text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Quarterly Retail Price (3 Mo) ($)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={draft.quarterlyPrice}
                  onChange={(e) => setDraft({ ...draft, quarterlyPrice: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm font-semibold tabular-nums text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Physician Consultation Cost ($)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={draft.consultationCost}
                  onChange={(e) => setDraft({ ...draft, consultationCost: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm tabular-nums text-[var(--text)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  B2B Partner Wholesale Price ($)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!canEdit}
                  value={draft.partnerPrice}
                  onChange={(e) => setDraft({ ...draft, partnerPrice: Number(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm tabular-nums text-[var(--text)]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] space-y-4">
              <div className="text-xs font-semibold text-[var(--text)]">Target Markup Configuration</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Markup Mode
                  </label>
                  <Select
                    value={draft.markupType}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        markupType: e.target.value as 'percentage' | 'fixed',
                      })
                    }
                    size="md"
                    className="w-full"
                  >
                    <option value="percentage">Percentage Markup (%)</option>
                    <option value="fixed">Fixed Dollar Markup ($)</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Target Markup ({draft.markupType === 'percentage' ? '%' : '$'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!canEdit}
                    value={draft.markupValue}
                    onChange={(e) => setDraft({ ...draft, markupValue: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm tabular-nums text-[var(--text)]"
                  />
                </div>
              </div>
              {canEdit && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      monthlyPrice: Math.round(liveMargin.suggestedPrice),
                      quarterlyPrice: Math.round(liveMargin.suggestedPrice * 2.75),
                    }))
                  }
                >
                  Apply Suggested Price ({formatCurrency(Math.round(liveMargin.suggestedPrice))}/mo)
                </Button>
              )}
            </div>
          </Card>

          {/* LIVE Profit Margin Calculator */}
          <Card className="lg:col-span-5 border-[#F5A623]/40 space-y-5">
            <div>
              <span className="text-xs font-semibold text-[#F5A623]">Live Economics Engine</span>
              <h3 className="text-2xl font-semibold text-[var(--text)] mt-0.5">
                Profit Margin Calculator
              </h3>
            </div>

            <div className="p-5 rounded-[14px] bg-[var(--elevated)]/80 border border-[var(--border)] text-center">
              <div className="text-xs text-[var(--muted)]">Monthly Net Margin</div>
              <div
                className={cn(
                  'text-4xl font-semibold tabular-nums mt-1',
                  liveMargin.marginPercent >= 45
                    ? 'text-[#3DDC97]'
                    : liveMargin.marginPercent >= 25
                    ? 'text-[#FFB020]'
                    : 'text-[#FF5C6C]'
                )}
              >
                {liveMargin.marginPercent.toFixed(1)}%
              </div>
              <div className="mt-1.5 text-xs text-[var(--muted)] tabular-nums">
                Gross Profit: <strong className="text-[var(--text)]">{formatCurrency(liveMargin.grossProfit)}</strong> / cycle
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Medication COGS</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(medCostTotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Physician Consult Fee</dt>
                <dd className="font-medium tabular-nums">{formatCurrency(draft.consultationCost)}</dd>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <dt className="font-medium text-[var(--text)]">Total Landed Cost</dt>
                <dd className="font-semibold tabular-nums">{formatCurrency(liveMargin.baseCost)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">Suggested Retail (Markup)</dt>
                <dd className="font-semibold text-[#F5A623] tabular-nums">
                  {formatCurrency(Math.round(liveMargin.suggestedPrice))}
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <dt className="text-[var(--muted)]">Quarterly Margin (3 Mo)</dt>
                <dd className="font-semibold text-[#3DDC97] tabular-nums">
                  {quarterlyMarginPct.toFixed(1)}% ({formatCurrency(quarterlyGrossProfit)})
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--muted)]">B2B Partner Margin</dt>
                <dd className="font-medium tabular-nums">
                  {draft.partnerPrice > 0
                    ? `${(((draft.partnerPrice - liveMargin.baseCost) / draft.partnerPrice) * 100).toFixed(1)}%`
                    : '0%'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}

      {/* e) Pharmacy Assignment & Priority Drag Reorder */}
      {activeTab === 'pharmacies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                Priority Fulfillment Order
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Drag rows or use arrows to set routing precedence (1 = highest priority)
              </p>
            </div>
            {draft.assignedPharmacyIds.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-8 text-center">
                Select at least one partner pharmacy from the directory on the right.
              </p>
            ) : (
              <div className="space-y-2.5">
                {draft.assignedPharmacyIds.map((phId, idx) => {
                  const ph = pharmacies.find((p) => p.id === phId);
                  if (!ph) return null;
                  return (
                    <div
                      key={ph.id}
                      draggable={canEdit}
                      onDragStart={() => setDraggedPhId(ph.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => dropPharmacyOn(ph.id)}
                      className="p-3.5 rounded-lg bg-[var(--elevated)]/75 border border-[var(--border)] flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GripVertical className="w-4 h-4 text-[var(--muted)] shrink-0" />
                        <span className="w-6 h-6 rounded-full bg-gold-gradient text-[#16120B] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--text)] truncate">
                            {ph.name}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {ph.state} · {ph.avgFulfillmentHours}h avg · {ph.licensedStates.length} states
                          </div>
                        </div>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePharmacyPriority(ph.id, 'up')}
                            aria-label="Move priority up"
                            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.assignedPharmacyIds.length - 1}
                            onClick={() => movePharmacyPriority(ph.id, 'down')}
                            aria-label="Move priority down"
                            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                Available Partner Pharmacies
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Toggle compounding partners eligible to fulfill this protocol
              </p>
            </div>
            <div className="space-y-2.5">
              {pharmacies.map((ph) => {
                const selected = draft.assignedPharmacyIds.includes(ph.id);
                return (
                  <button
                    key={ph.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => togglePharmacyAssigned(ph.id)}
                    className={cn(
                      'w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:cursor-default',
                      selected
                        ? 'border-[#F5A623] bg-[#F5A623]/10'
                        : 'border-[var(--border)] bg-[var(--elevated)]/40 hover:border-[var(--border)]'
                    )}
                  >
                    <div>
                      <div className="text-sm font-medium text-[var(--text)]">{ph.name}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {ph.city}, {ph.state} · {ph.licensedStates.length} states · {ph.onTimeRate}% SLA
                      </div>
                    </div>
                    <Badge variant={selected ? 'gold' : 'neutral'}>
                      {selected ? 'Assigned' : 'Add'}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* f) Interactive 50-State Availability Grid */}
      {activeTab === 'states' && (
        <Card className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                US State Regulatory Availability ({draft.availableStates.length} / 50)
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Click any state to toggle clinical prescribing & shipment eligibility
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'West', 'Midwest', 'South', 'Northeast'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                    regionFilter === reg
                      ? 'bg-gold-gradient text-[#16120B]'
                      : 'bg-[var(--elevated)] text-[var(--muted)] hover:text-[var(--text)]'
                  )}
                >
                  {reg}
                </button>
              ))}
              {canEdit && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDraft((d) => ({ ...d, availableStates: ALL_STATE_CODES }))}
                  >
                    Select All 50
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDraft((d) => ({ ...d, availableStates: [] }))}
                  >
                    Clear All
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
            {visibleStates.map((st) => {
              const enabled = draft.availableStates.includes(st.code);
              return (
                <button
                  key={st.code}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleState(st.code)}
                  title={st.name}
                  className={cn(
                    'p-3 rounded-lg border text-left transition-all cursor-pointer disabled:cursor-default flex flex-col justify-between',
                    enabled
                      ? 'border-[#F5A623] bg-[#F5A623]/14 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--elevated)]/40 text-[var(--muted)] hover:border-[var(--border)]'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{st.code}</span>
                    {enabled && <Check className="w-3.5 h-3.5 text-[#F5A623]" />}
                  </div>
                  <span className="mt-1 text-[10px] truncate opacity-80">{st.name}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (existing) {
            void deleteTreatment(existing.id);
            navigate('/treatments');
          }
        }}
        title="Delete Treatment Protocol?"
        description={`Remove "${draft.name}" from the active treatment catalog?`}
        confirmLabel="Delete Treatment"
      />
    </PageTransition>
  );
};
