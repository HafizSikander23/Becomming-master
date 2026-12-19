import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useDebounce } from '../hooks/useDebounce';
import type { Treatment, TreatmentCategory } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Toggle } from '../components/ui/Toggle';
import { SearchInput } from '../components/ui/SearchInput';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import {
  calculateTreatmentMargin,
  formatCurrency,
  parseTreatmentsCsv,
  type ParsedCsvTreatmentRow,
} from '../utils/format';
import { Select } from '../components/ui/Select';

const CATEGORIES: TreatmentCategory[] = [
  'Weight Management',
  'Hormone Therapy',
  'Dermatology',
  'Sexual Wellness',
  'Hair Restoration',
  'Longevity',
];

const SAMPLE_CSV = `Name,Category,MonthlyPrice,QuarterlyPrice,MedicationName,MedicationCost
Sermorelin Peptide Restorative,Longevity,289,780,Sermorelin Acetate 9mg,96
Estriol Facial Vitality Cream,Dermatology,119,319,Estriol 0.3% + Hyaluronic,29
Broken Row Example,InvalidCategory,-40,200,,15`;

export const TreatmentsPage: React.FC = () => {
  const navigate = useNavigate();

  const treatments = useAppStore((s) => s.treatments);
  const treatmentsLoading = useAppStore((s) => s.treatmentsLoading);
  const heroshipSyncing = useAppStore((s) => s.heroshipSyncing);
  const fetchTreatments = useAppStore((s) => s.fetchTreatments);
  const syncHeroshipCatalog = useAppStore((s) => s.syncHeroshipCatalog);
  const toggleTreatmentActive = useAppStore((s) => s.toggleTreatmentActive);
  const importTreatments = useAppStore((s) => s.importTreatments);
  const can = useAppStore((s) => s.can);
  const authMode = useAppStore((s) => s.authMode);
  const loading = treatmentsLoading;
  const heroshipLinkedCount = useMemo(
    () => treatments.filter((t) => Boolean(t.heroshipOfferId)).length,
    [treatments]
  );

  useEffect(() => {
    void fetchTreatments();
  }, [fetchTreatments, authMode]);

  const [view, setView] = useState<'grid' | 'list'>('list');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const pharmacies = useAppStore((s) => s.pharmacies);
  const fetchPharmacies = useAppStore((s) => s.fetchPharmacies);

  useEffect(() => {
    void fetchPharmacies();
  }, [fetchPharmacies, authMode]);

  const pharmacyNameById = useMemo(() => {
    const map = new Map<string, string>();
    pharmacies.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [pharmacies]);

  const getAvailablePharmacies = (t: Treatment): string[] => {
    if (t.heroshipPharmacyName) return [t.heroshipPharmacyName];
    return t.assignedPharmacyIds
      .map((id) => pharmacyNameById.get(id))
      .filter((name): name is string => Boolean(name));
  };

  // CSV Import Modal State
  const [importOpen, setImportOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedCsvTreatmentRow[]>([]);
  const [fileName, setFileName] = useState('');

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return treatments.filter((t) => {
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.category} ${t.description} ${t.medications.map((m) => m.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [treatments, debouncedSearch, categoryFilter]);

  const handleCsvText = (text: string, name: string) => {
    setFileName(name);
    setParsedRows(parseTreatmentsCsv(text));
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      handleCsvText(String(reader.result || ''), file.name);
    };
    reader.readAsText(file);
  };

  const validRows = parsedRows.filter((r) => r.errors.length === 0);
  const errorRowCount = parsedRows.length - validRows.length;

  const handleConfirmImport = () => {
    if (validRows.length === 0) return;
    void importTreatments(
      validRows.map((r) => ({
        name: r.name,
        category: r.category as TreatmentCategory,
        monthlyPrice: r.monthlyPrice,
        quarterlyPrice: r.quarterlyPrice,
        medicationName: r.medicationName,
        medicationCost: r.medicationCost,
      }))
    ).then(() => {
      setImportOpen(false);
      setParsedRows([]);
      setFileName('');
    });
  };

  const getMargin = (t: Treatment) => {
    const medTotal = t.medications.reduce((s, m) => s + m.medicationCost, 0);
    return calculateTreatmentMargin({
      monthlyPrice: t.monthlyPrice,
      medicationCostTotal: medTotal,
      consultationCost: t.consultationCost,
      markupType: t.markupType,
      markupValue: t.markupValue,
    });
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text)]">
            Treatments & Medications
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Formulations, dosage tiers, margin pricing, and Heroship pharmacy offers.
            {authMode === 'api' && heroshipLinkedCount > 0
              ? ` ${heroshipLinkedCount} linked to Heroship.`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {can('treatments', 'create') && authMode === 'api' && (
            <Button
              variant="secondary"
              size="md"
              loading={heroshipSyncing}
              leftIcon={<RefreshCw className={`w-4 h-4 text-[#F5A623] ${heroshipSyncing ? 'animate-spin' : ''}`} />}
              onClick={() => void syncHeroshipCatalog()}
            >
              Sync Heroship
            </Button>
          )}
          {can('treatments', 'create') && (
            <>
              <Button
                variant="secondary"
                size="md"
                leftIcon={<Upload className="w-4 h-4 text-[#F5A623]" />}
                onClick={() => setImportOpen(true)}
              >
                Import CSV
              </Button>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => navigate('/treatments/new')}
              >
                New Treatment
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filters & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search treatments or active ingredients..."
            className="w-full sm:w-72"
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            size="md"
            className="w-full sm:w-auto sm:min-w-[160px]"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>

        <Tabs
          variant="segmented"
          layoutId="treatments-view-toggle"
          activeTab={view}
          onChange={(id) => setView(id as 'grid' | 'list')}
          tabs={[
            { id: 'grid', label: 'Grid', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
            { id: 'list', label: 'List', icon: <List className="w-3.5 h-3.5" /> },
          ]}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-60 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No treatments match your filter"
            description="Try clearing your search or create a new clinical treatment protocol."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setCategoryFilter('ALL');
            }}
          />
        </Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((t) => {
            const margin = getMargin(t);
            return (
              <Card
                key={t.id}
                hoverable
                onClick={() => navigate(`/treatments/${t.id}`)}
                className="flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-xs font-medium text-[#F5A623]">{t.category}</div>
                        {t.heroshipOfferId && (
                          <Badge variant="neutral" className="text-[10px]">
                            Heroship
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold text-[var(--text)] mt-0.5 leading-snug">
                        {t.name}
                      </h3>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Toggle
                        size="sm"
                        checked={t.active}
                        disabled={!can('treatments', 'edit')}
                        onChange={() => toggleTreatmentActive(t.id)}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed line-clamp-2">
                    {t.shortDescription || t.description}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[var(--border)]">
                    <div>
                      <div className="text-[11px] text-[var(--muted)]">Base price</div>
                      <div className="text-xl font-semibold text-[var(--text)] tabular-nums mt-0.5">
                        {formatCurrency(t.basePrice ?? t.monthlyPrice)}
                      </div>
                      {t.heroshipClinicPrice != null && (
                        <div className="text-[11px] text-[var(--muted)] mt-0.5">
                          Clinic {formatCurrency(t.heroshipClinicPrice)}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--muted)]">Gross Margin</div>
                      <div className="text-sm font-semibold text-[#3DDC97] tabular-nums mt-1.5">
                        {margin.marginPercent.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[var(--muted)]">Medications</div>
                      <div className="text-sm font-semibold text-[var(--text)] tabular-nums mt-1.5">
                        {t.medications.length} active
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--muted)] pt-3 border-t border-[var(--border)]">
                    <span className="inline-flex items-center gap-1.5 tabular-nums min-w-0">
                      <Building2 className="w-3.5 h-3.5 text-[#F5A623] shrink-0" />
                      <span className="truncate">
                        {t.heroshipPharmacyName
                          ? t.heroshipPharmacyName
                          : `${t.assignedPharmacyIds.length} Pharmacies`}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-[#F5A623]" />
                      {t.availableStates.length} States
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--elevated)]/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Available pharmacies</th>
                  <th className="px-4 py-3.5 text-right">Base price</th>
                  <th className="px-4 py-3.5">Availability</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((t) => {
                  const availablePharmacies = getAvailablePharmacies(t);
                  const basePrice = t.basePrice ?? t.monthlyPrice;
                  const clinicPrice = t.heroshipClinicPrice;
                  const packageLine =
                    t.shortDescription ||
                    t.medications[0]?.dosage ||
                    (t.heroshipOfferId ? 'Heroship offer' : `${t.medications.length} med(s)`);
                  const availabilityLabel =
                    availablePharmacies.length <= 1 ? 'Single pharmacy' : 'Multi pharmacy';

                  return (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`/treatments/${t.id}`)}
                      className="hover:bg-[var(--elevated)]/65 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4 align-top">
                        <div className="font-medium text-[var(--text)] leading-snug max-w-xl">
                          {t.name}
                        </div>
                        <div className="mt-1 text-xs text-[var(--muted)] line-clamp-1">{packageLine}</div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <Badge
                          variant={t.category === 'Hormone Therapy' ? 'info' : 'neutral'}
                          className="uppercase text-[10px] tracking-wide"
                        >
                          {t.category === 'Hormone Therapy'
                            ? 'Hormone'
                            : t.category === 'Longevity'
                              ? 'Wellness'
                              : t.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 align-top">
                        {availablePharmacies.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {availablePharmacies.map((name) => (
                              <span
                                key={name}
                                className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2 py-0.5 text-xs text-[var(--text)]"
                              >
                                {name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top text-right tabular-nums">
                        <div className="font-semibold text-[var(--text)]">
                          {formatCurrency(basePrice)}
                        </div>
                        {clinicPrice != null && (
                          <div className="mt-1 text-[11px] text-[var(--muted)]">
                            Clinic {formatCurrency(clinicPrice)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <Badge variant="neutral" className="uppercase text-[10px] tracking-wide">
                          {availabilityLabel}
                        </Badge>
                      </td>
                      <td
                        className="px-5 py-4 align-top text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Toggle
                          size="sm"
                          checked={t.active}
                          disabled={!can('treatments', 'edit')}
                          onChange={() => toggleTreatmentActive(t.id)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        size="xl"
        title="Import Treatments & Medications (CSV)"
        subtitle="Upload a CSV catalog file to preview, validate errors, and bulk import protocols."
        footer={
          <>
            <Button variant="secondary" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={validRows.length === 0}
              onClick={handleConfirmImport}
            >
              Confirm Import ({validRows.length} Valid)
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileUpload(file);
            }}
            className={`rounded-[14px] border-2 border-dashed p-8 text-center transition-colors ${
              dragActive
                ? 'border-[#F5A623] bg-[#F5A623]/10'
                : 'border-[var(--border)] bg-[var(--elevated)]/40'
            }`}
          >
            <FileSpreadsheet className="w-9 h-9 text-[#F5A623] mx-auto mb-3" />
            <div className="text-sm font-medium text-[var(--text)]">
              {fileName ? `Loaded: ${fileName}` : 'Drag & drop your treatments CSV file here'}
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Columns: Name, Category, MonthlyPrice, QuarterlyPrice, MedicationName, MedicationCost
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <label className="inline-flex items-center px-3.5 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[color-mix(in_srgb,var(--border)_50%,var(--muted))] text-xs font-medium cursor-pointer transition-colors">
                Browse CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCsvText(SAMPLE_CSV, 'becoming-sample-catalog.csv')}
              >
                Load Sample CSV (with Validation Demo)
              </Button>
            </div>
          </div>

          {/* Preview & Validation Table */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[#3DDC97] font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    {validRows.length} valid rows ready
                  </span>
                  {errorRowCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[#FF5C6C] font-medium">
                      <AlertCircle className="w-4 h-4" />
                      {errorRowCount} row(s) with validation errors (will be skipped)
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border)] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[var(--elevated)]/60 border-b border-[var(--border)] text-[var(--muted)]">
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Treatment Name</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5 text-right">Monthly</th>
                      <th className="px-3 py-2.5">Medication</th>
                      <th className="px-3 py-2.5">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {parsedRows.map((row) => {
                      const hasErr = row.errors.length > 0;
                      return (
                        <tr
                          key={row.rowIndex}
                          className={hasErr ? 'bg-[#FF5C6C]/8' : ''}
                        >
                          <td className="px-3 py-2.5 tabular-nums text-[var(--muted)]">
                            #{row.rowIndex}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-[var(--text)]">
                            {row.name || '—'}
                          </td>
                          <td className="px-3 py-2.5">{row.category || '—'}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {formatCurrency(row.monthlyPrice)}
                          </td>
                          <td className="px-3 py-2.5">
                            {row.medicationName || '—'} ({formatCurrency(row.medicationCost)})
                          </td>
                          <td className="px-3 py-2.5">
                            {hasErr ? (
                              <span className="text-[#FF5C6C] font-medium">
                                {row.errors.join('; ')}
                              </span>
                            ) : (
                              <Badge variant="success">Valid</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </PageTransition>
  );
};
