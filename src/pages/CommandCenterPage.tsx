import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Info,
  Pause,
  Play,
  Server,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { SIMULATED_LIVE_ALERTS } from '../data/mockData';
import type { AlertSeverity, OrderStatus } from '../types';
import { PageTransition } from '../components/ui/PageTransition';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, getStatusBadgeVariant } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { cn, formatCurrency, formatRelativeTime } from '../utils/format';

const SYSTEM_SERVICES = [
  { name: 'BECOMING Core API', status: 'operational' as const, uptime: '99.98%', latency: '42ms' },
  { name: 'Stripe Healthcare Billing', status: 'operational' as const, uptime: '99.99%', latency: '88ms' },
  { name: 'DoseSpot e-Prescribing', status: 'operational' as const, uptime: '99.92%', latency: '114ms' },
  { name: 'Pharmacy Routing Mesh', status: 'degraded' as const, uptime: '98.74%', latency: '340ms' },
  { name: 'Cold-Chain Courier Webhooks', status: 'operational' as const, uptime: '99.95%', latency: '67ms' },
];

const BOARD_STATUSES: OrderStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Sent to Pharmacy',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function playSubtleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio context autoplay errors
  }
}

export const CommandCenterPage: React.FC = () => {
  const navigate = useNavigate();

  const alerts = useAppStore((s) => s.alerts);
  const orders = useAppStore((s) => s.orders);
  const leads = useAppStore((s) => s.leads);
  const pharmacies = useAppStore((s) => s.pharmacies);
  const currentUser = useAppStore((s) => s.currentUser);
  const pushLiveAlert = useAppStore((s) => s.pushLiveAlert);
  const updateAlertStatus = useAppStore((s) => s.updateAlertStatus);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const updateLead = useAppStore((s) => s.updateLead);
  const can = useAppStore((s) => s.can);

  const [liveEnabled, setLiveEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<'all' | AlertSeverity>('all');
  const [showResolved, setShowResolved] = useState(false);

  const simIndexRef = useRef(0);

  // Live event simulator every 11 seconds
  useEffect(() => {
    if (!liveEnabled) return;
    const timer = setInterval(() => {
      const nextEvent = SIMULATED_LIVE_ALERTS[simIndexRef.current % SIMULATED_LIVE_ALERTS.length];
      simIndexRef.current += 1;
      pushLiveAlert(nextEvent);
      if (soundEnabled) playSubtleChime();
    }, 11000);
    return () => clearInterval(timer);
  }, [liveEnabled, soundEnabled, pushLiveAlert]);

  const criticalOpenAlerts = useMemo(
    () => alerts.filter((a) => a.severity === 'critical' && a.status === 'open'),
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (!showResolved && a.status === 'resolved') return false;
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      return true;
    });
  }, [alerts, severityFilter, showResolved]);

  const pendingApprovalOrders = useMemo(
    () => orders.filter((o) => o.status === 'Pending' || o.status === 'Under Review'),
    [orders]
  );

  const unassignedLeads = useMemo(
    () => leads.filter((l) => l.ownerName === 'Unassigned' && l.stage !== 'Lost'),
    [leads]
  );

  const lowActivityPharmacies = useMemo(
    () => pharmacies.filter((p) => p.status === 'Low Activity' || p.avgFulfillmentHours > 24),
    [pharmacies]
  );

  const orderCountsByStatus = useMemo(() => {
    const map: Record<string, number> = {};
    BOARD_STATUSES.forEach((st) => {
      map[st] = orders.filter((o) => o.status === st).length;
    });
    return map;
  }, [orders]);

  return (
    <PageTransition className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[var(--text)]">
            Operations Command Center
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Live clinical dispatch telemetry, SLA exception triage, and real-time network health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={liveEnabled ? <Pause className="w-3.5 h-3.5 text-[#3DDC97]" /> : <Play className="w-3.5 h-3.5 text-[#FFB020]" />}
            onClick={() => setLiveEnabled((v) => !v)}
          >
            {liveEnabled ? 'Live Feed Active' : 'Live Feed Paused'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#F5A623]" /> : <VolumeX className="w-3.5 h-3.5" />}
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playSubtleChime();
            }}
          >
            {soundEnabled ? 'Chime On' : 'Chime Off'}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const nextEvent =
                SIMULATED_LIVE_ALERTS[simIndexRef.current % SIMULATED_LIVE_ALERTS.length];
              simIndexRef.current += 1;
              pushLiveAlert(nextEvent);
              if (soundEnabled) playSubtleChime();
            }}
          >
            Simulate Event
          </Button>
        </div>
      </div>

      {/* Critical Alerts Priority Banner */}
      {criticalOpenAlerts.length > 0 && (
        <div className="rounded-[16px] bg-[#FF5C6C]/10 border border-[#FF5C6C]/35 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#FF5C6C]">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              <span>Critical Alerts Requiring Immediate Action ({criticalOpenAlerts.length})</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {criticalOpenAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-[12px] bg-[var(--surface)] border border-[#FF5C6C]/30 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="danger">{alert.category}</Badge>
                    <span className="text-[11px] text-[var(--muted)]">
                      {formatRelativeTime(alert.timestamp)}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold text-[var(--text)]">{alert.title}</div>
                  <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
                    {alert.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                  {can('command_center', 'edit') && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => updateAlertStatus(alert.id, 'acknowledged')}
                      >
                        Acknowledge
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateAlertStatus(alert.id, 'resolved')}
                      >
                        Resolve
                      </Button>
                    </>
                  )}
                  {alert.targetPath && (
                    <Button
                      variant="ghost"
                      size="sm"
                      rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
                      onClick={() => navigate(alert.targetPath!)}
                      className="ml-auto text-[#F5A623]"
                    >
                      Inspect
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order Status Board */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
              Live Order Status Board
            </h2>
            <p className="text-xs text-[var(--muted)]">Click any pipeline stage to filter orders</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {BOARD_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => navigate(`/orders?status=${encodeURIComponent(st)}`)}
              className="p-3.5 rounded-[12px] bg-[var(--elevated)]/60 border border-[var(--border)] hover:border-[#F5A623]/60 text-left transition-all cursor-pointer group"
            >
              <div className="font-serif-display text-2xl font-semibold text-[var(--text)] group-hover:text-[#F5A623] tabular-nums">
                {orderCountsByStatus[st] ?? 0}
              </div>
              <div className="mt-1 text-xs text-[var(--muted)] truncate">{st}</div>
            </button>
          ))}
        </div>
      </Card>

      {/* Main Grid: Live Alerts Stream + Pending Attention Queues */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Alerts Stream */}
        <Card className="xl:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
                Real-Time Event & Alert Feed
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Synchronized with the top-bar notification center
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Tabs
                variant="segmented"
                layoutId="cc-severity-filter"
                activeTab={severityFilter}
                onChange={(id) => setSeverityFilter(id as 'all' | AlertSeverity)}
                tabs={[
                  { id: 'all', label: 'All' },
                  { id: 'critical', label: 'Critical' },
                  { id: 'warning', label: 'Warning' },
                  { id: 'info', label: 'Info' },
                ]}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Showing {filteredAlerts.length} events</span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showResolved}
                onChange={(e) => setShowResolved(e.target.checked)}
                className="rounded accent-[#F5A623]"
              />
              <span>Show resolved</span>
            </label>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {filteredAlerts.map((alert) => {
                const icon =
                  alert.severity === 'critical' ? (
                    <AlertOctagon className="w-4 h-4 text-[#FF5C6C] shrink-0 mt-0.5" />
                  ) : alert.severity === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-[#5CA8FF] shrink-0 mt-0.5" />
                  );

                return (
                  <motion.div
                    key={alert.id}
                    layout
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className={cn(
                      'p-4 rounded-[12px] border bg-[var(--elevated)]/55 flex flex-col sm:flex-row sm:items-start justify-between gap-3',
                      alert.status === 'resolved'
                        ? 'opacity-60 border-[var(--border)]'
                        : 'border-[var(--border)]'
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {icon}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--text)]">
                            {alert.title}
                          </span>
                          <Badge variant={getStatusBadgeVariant(alert.status)}>
                            {alert.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
                          {alert.description}
                        </p>
                        <div className="mt-1.5 text-[11px] text-[var(--muted)]">
                          {alert.category} · {formatRelativeTime(alert.timestamp)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {can('command_center', 'edit') && alert.status === 'open' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => updateAlertStatus(alert.id, 'acknowledged')}
                        >
                          Acknowledge
                        </Button>
                      )}
                      {can('command_center', 'edit') && alert.status !== 'resolved' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Check className="w-3.5 h-3.5 text-[#3DDC97]" />}
                          onClick={() => updateAlertStatus(alert.id, 'resolved')}
                        >
                          Resolve
                        </Button>
                      )}
                      {alert.targetPath && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(alert.targetPath!)}
                        >
                          View
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </Card>

        {/* Pending Items Needing Attention + System Health */}
        <div className="xl:col-span-5 space-y-6">
          <Card className="space-y-5">
            <h2 className="font-serif-display text-xl font-semibold text-[var(--text)]">
              Pending Items Needing Attention
            </h2>

            {/* Orders Awaiting Approval */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text)]">
                  Orders Awaiting Approval ({pendingApprovalOrders.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/orders?status=Pending')}
                  className="text-[#F5A623] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {pendingApprovalOrders.length === 0 ? (
                <div className="p-3 rounded-[10px] bg-[#3DDC97]/10 text-xs text-[#3DDC97] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  All clinical orders are reviewed!
                </div>
              ) : (
                pendingApprovalOrders.slice(0, 3).map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-[10px] bg-[var(--elevated)]/65 border border-[var(--border)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {o.id} · {o.patientName}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate">
                        {o.treatmentName} · {formatCurrency(o.amount)}
                      </div>
                    </div>
                    {can('orders', 'edit') && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          updateOrderStatus(o.id, 'Approved', 'Approved via Command Center')
                        }
                      >
                        Approve
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Unassigned Leads */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text)]">
                  Unassigned Leads ({unassignedLeads.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/leads')}
                  className="text-[#F5A623] hover:underline cursor-pointer"
                >
                  Pipeline
                </button>
              </div>
              {unassignedLeads.length === 0 ? (
                <div className="p-3 rounded-[10px] bg-[#3DDC97]/10 text-xs text-[#3DDC97] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Every inbound lead has a concierge owner.
                </div>
              ) : (
                unassignedLeads.map((l) => (
                  <div
                    key={l.id}
                    className="p-3 rounded-[10px] bg-[var(--elevated)]/65 border border-[var(--border)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        {l.name} ({l.state})
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate">
                        Score {l.score} · {l.interestedTreatmentName}
                      </div>
                    </div>
                    {can('leads', 'edit') && currentUser && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          updateLead(l.id, {
                            ownerName: currentUser.name,
                            ownerInitials: currentUser.avatarInitials,
                          })
                        }
                      >
                        Claim
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Low-Activity / Slow SLA Pharmacies */}
            <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
              <div className="text-xs font-semibold text-[var(--text)]">
                Low-Activity / SLA Watch Pharmacies ({lowActivityPharmacies.length})
              </div>
              {lowActivityPharmacies.map((ph) => (
                <div
                  key={ph.id}
                  onClick={() => navigate(`/pharmacies/${ph.id}`)}
                  className="p-3 rounded-[10px] bg-[var(--elevated)]/65 border border-[#FFB020]/30 flex items-center justify-between gap-2 cursor-pointer hover:border-[#F5A623]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text)] truncate">
                      {ph.name}
                    </div>
                    <div className="text-[11px] text-[#FFB020] tabular-nums">
                      Avg SLA {ph.avgFulfillmentHours}h · On-time {ph.onTimeRate}%
                    </div>
                  </div>
                  <Badge variant="warning">{ph.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          {/* System Health Tiles */}
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#F5A623]" />
              <h2 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                System & Integration Health
              </h2>
            </div>
            <div className="space-y-2.5">
              {SYSTEM_SERVICES.map((svc) => {
                const isOp = svc.status === 'operational';
                return (
                  <div
                    key={svc.name}
                    className="p-3 rounded-[10px] bg-[var(--elevated)]/60 border border-[var(--border)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-2.5 w-2.5 shrink-0">
                        <span
                          className={cn(
                            'animate-ping absolute inline-flex h-full w-full rounded-full opacity-70',
                            isOp ? 'bg-[#3DDC97]' : 'bg-[#FFB020]'
                          )}
                        />
                        <span
                          className={cn(
                            'relative inline-flex rounded-full h-2.5 w-2.5',
                            isOp ? 'bg-[#3DDC97]' : 'bg-[#FFB020]'
                          )}
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text)] truncate">
                          {svc.name}
                        </div>
                        <div className="text-[11px] text-[var(--muted)] tabular-nums">
                          Uptime {svc.uptime} · {svc.latency}
                        </div>
                      </div>
                    </div>
                    <Badge variant={isOp ? 'success' : 'warning'}>
                      {isOp ? 'Healthy' : 'Degraded'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
};
