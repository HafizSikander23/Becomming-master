export function formatCurrency(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const diffMs = Date.now() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function calculateTreatmentMargin(params: {
  monthlyPrice: number;
  medicationCostTotal: number;
  consultationCost: number;
  markupType: 'percentage' | 'fixed';
  markupValue: number;
}) {
  const baseCost = params.medicationCostTotal + params.consultationCost;
  const suggestedPrice =
    params.markupType === 'percentage'
      ? baseCost * (1 + params.markupValue / 100)
      : baseCost + params.markupValue;
  const grossProfit = params.monthlyPrice - baseCost;
  const marginPercent =
    params.monthlyPrice > 0 ? (grossProfit / params.monthlyPrice) * 100 : 0;

  return {
    baseCost,
    suggestedPrice,
    grossProfit,
    marginPercent,
  };
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export interface ParsedCsvTreatmentRow {
  rowIndex: number;
  name: string;
  category: string;
  monthlyPrice: number;
  quarterlyPrice: number;
  medicationName: string;
  medicationCost: number;
  errors: string[];
}

const VALID_CATEGORIES = [
  'Weight Management',
  'Hormone Therapy',
  'Dermatology',
  'Sexual Wellness',
  'Hair Restoration',
  'Longevity',
];

export function parseTreatmentsCsv(text: string): ParsedCsvTreatmentRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  return lines.slice(1).map((line, idx) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const [name = '', category = '', monthlyRaw = '', quarterlyRaw = '', medName = '', medCostRaw = ''] = cols;
    const monthlyPrice = Number(monthlyRaw);
    const quarterlyPrice = Number(quarterlyRaw);
    const medicationCost = Number(medCostRaw);
    const errors: string[] = [];

    if (!name) errors.push('Missing treatment name');
    if (!VALID_CATEGORIES.includes(category)) {
      errors.push(`Invalid category "${category || 'empty'}"`);
    }
    if (Number.isNaN(monthlyPrice) || monthlyPrice <= 0) {
      errors.push('Monthly price must be > 0');
    }
    if (Number.isNaN(quarterlyPrice) || quarterlyPrice <= 0) {
      errors.push('Quarterly price must be > 0');
    }
    if (!medName) errors.push('Missing medication name');
    if (Number.isNaN(medicationCost) || medicationCost < 0) {
      errors.push('Invalid medication cost');
    }

    return {
      rowIndex: idx + 2,
      name,
      category,
      monthlyPrice: Number.isNaN(monthlyPrice) ? 0 : monthlyPrice,
      quarterlyPrice: Number.isNaN(quarterlyPrice) ? 0 : quarterlyPrice,
      medicationName: medName,
      medicationCost: Number.isNaN(medicationCost) ? 0 : medicationCost,
      errors,
    };
  });
}
