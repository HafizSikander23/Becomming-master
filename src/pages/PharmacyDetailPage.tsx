import React, { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { formatCurrency, formatDate } from '../utils/format';

export const PharmacyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const pharmacies = useAppStore((s) => s.pharmacies);
  const treatments = useAppStore((s) => s.treatments);
  const orders = useAppStore((s) => s.orders);

  const pharmacy = pharmacies.find((p) => p.id === id);

  const assignedTreatments = useMemo(
    () => treatments.filter((t) => id && t.assignedPharmacyIds.includes(id)),
    [treatments, id]
  );

  const routedOrders = useMemo(
    () => orders.filter((o) => o.pharmacyId === id),
    [orders, id]
  );

  if (!pharmacy) {
    return (
      <PageTransition>
        <Card>
          <EmptyState
            title="Pharmacy not found"
            description="Return to the partner directory to browse active fulfillment pharmacies."
            actionLabel="Back to Pharmacies"
            onAction={() => navigate('/pharmacies')}
          />
        </Card>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/pharmacies')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[#F5A623] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Pharmacy Network
        </button>

        <Card>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#F5A623]">{pharmacy.code}</span>
                <Badge variant={getStatusBadgeVariant(pharmacy.status)}>{pharmacy.status}</Badge>
              </div>
              <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)] mt-1">
                {pharmacy.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span>Lead: {pharmacy.contactName}</span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#F5A623]" />
                  {pharmacy.email}
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#F5A623]" />
                  {pharmacy.phone}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F5A623]" />
                  {pharmacy.city}, {pharmacy.state}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-[var(--muted)]">Orders Fulfilled</div>
              <div className="font-serif-display text-2xl font-semibold tabular-nums mt-0.5">
                {pharmacy.ordersHandled.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Avg Fulfillment SLA</div>
              <div className="font-serif-display text-2xl font-semibold text-gold-gradient tabular-nums mt-0.5">
                {pharmacy.avgFulfillmentHours} hrs
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">On-Time Rate</div>
              <div className="font-serif-display text-2xl font-semibold text-[#3DDC97] tabular-nums mt-0.5">
                {pharmacy.onTimeRate}%
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Licensed States</div>
              <div className="font-serif-display text-2xl font-semibold tabular-nums mt-0.5">
                {pharmacy.licensedStates.length} / 50
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h2 className="font-serif-display text-xl font-semibold text-[var(--text)] mb-1">
            Monthly Fulfillment Volume
          </h2>
          <p className="text-xs text-[var(--muted)] mb-5">
            6-month prescription dispatch trend
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={pharmacy.monthlyTrend}>
                <defs>
                  <linearGradient id="phGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F5A623" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#F5A623" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="orders"
                  stroke="#F5A623"
                  strokeWidth={2.5}
                  fill="url(#phGoldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
            Assigned Clinical Treatments ({assignedTreatments.length})
          </h2>
          <div className="space-y-2.5">
            {assignedTreatments.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate(`/treatments/${t.id}`)}
                className="w-full p-3 rounded-[12px] bg-[var(--elevated)]/60 border border-[var(--border)] hover:border-[#F5A623]/50 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text)] truncate">{t.name}</div>
                  <div className="text-xs text-[var(--muted)]">{t.category}</div>
                </div>
                <span className="text-xs font-semibold text-[#F5A623] shrink-0">
                  Priority #{t.assignedPharmacyIds.indexOf(pharmacy.id) + 1}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Routed Orders */}
      <Card padding="none">
        <div className="px-6 py-4 border-b border-[var(--border)]">
          <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
            Recent Routed Orders ({routedOrders.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--elevated)]/40 text-xs text-[var(--muted)]">
                <th className="px-5 py-3">Order ID</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Treatment</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {routedOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => navigate(`/orders/${o.id}`)}
                  className="hover:bg-[var(--elevated)]/60 cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#F5A623]">
                    {o.id}
                  </td>
                  <td className="px-4 py-3.5 font-medium">{o.patientName}</td>
                  <td className="px-4 py-3.5 text-xs text-[var(--muted)]">{o.treatmentName}</td>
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
      </Card>
    </PageTransition>
  );
};
