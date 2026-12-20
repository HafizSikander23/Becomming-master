import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  // Activity,
  Building2,
  CreditCard,
  FlaskConical,
  Handshake,
  LayoutDashboard,
  MessageSquare,
  Search,
  ShoppingBag,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { Badge, getStatusBadgeVariant } from './Badge';
import { formatCurrency } from '../../utils/format';
import { fetchAdminOrders } from '../../api/orders';
import type { Order } from '../../types';

export const CommandPalette: React.FC = () => {
  const open = useAppStore((s) => s.commandPaletteOpen);
  const setOpen = useAppStore((s) => s.setCommandPaletteOpen);
  const patients = useAppStore((s) => s.patients);
  const leads = useAppStore((s) => s.leads);
  const treatments = useAppStore((s) => s.treatments);
  const pharmacies = useAppStore((s) => s.pharmacies);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAdminOrders();
        if (!cancelled) setOrders(res.data);
      } catch {
        if (!cancelled) setOrders([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) {
      return {
        patients: patients.slice(0, 3),
        orders: orders.slice(0, 3),
        leads: leads.slice(0, 3),
        treatments: [],
        pharmacies: [],
      };
    }
    return {
      patients: patients
        .filter(
          (p) =>
            `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
            p.email.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        )
        .slice(0, 4),
      orders: orders
        .filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            (o.orderNumber || '').toLowerCase().includes(q) ||
            o.patientName.toLowerCase().includes(q) ||
            o.treatmentName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      leads: leads
        .filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.interestedTreatmentName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      treatments: treatments
        .filter(
          (t) =>
            t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)
        )
        .slice(0, 3),
      pharmacies: pharmacies
        .filter(
          (ph) =>
            ph.name.toLowerCase().includes(q) || ph.state.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [q, patients, orders, leads, treatments, pharmacies]);

  const go = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  const hasResults =
    results.patients.length +
      results.orders.length +
      results.leads.length +
      results.treatments.length +
      results.pharmacies.length >
    0;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Search"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-2xl rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)]">
              <Search className="w-4 h-4 text-[#F5A623] shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patients, orders (#ORD-...), leads, treatments, or pharmacies..."
                className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {!q && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Quick Navigation
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {[
                      { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
                      // Command Center is hidden until live ops alerts are wired.
                      // { label: 'Command Center', path: '/command-center', icon: <Activity className="w-3.5 h-3.5" /> },
                      { label: 'Patients', path: '/patients', icon: <Users className="w-3.5 h-3.5" /> },
                      { label: 'Leads Pipeline', path: '/leads', icon: <UserPlus className="w-3.5 h-3.5" /> },
                      { label: 'Product orders', path: '/orders', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
                      { label: 'Treatments', path: '/treatments', icon: <FlaskConical className="w-3.5 h-3.5" /> },
                      { label: 'Partners', path: '/partners', icon: <Handshake className="w-3.5 h-3.5" /> },
                      { label: 'Providers', path: '/providers', icon: <Stethoscope className="w-3.5 h-3.5" /> },
                      { label: 'Messenger', path: '/messenger', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                      { label: 'Payments', path: '/payments', icon: <CreditCard className="w-3.5 h-3.5" /> },
                    ].map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => go(item.path)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text)] bg-[var(--elevated)]/60 hover:bg-[#F5A623]/15 hover:text-[var(--text)] transition-colors cursor-pointer"
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!hasResults && (
                <div className="py-10 text-center text-sm text-[var(--muted)]">
                  No matches found for "{query}".
                </div>
              )}

              {results.patients.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Patients
                  </div>
                  <div className="space-y-1">
                    {results.patients.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => go(`/patients/${p.id}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--elevated)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Users className="w-4 h-4 text-[#F5A623] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate">
                              {p.firstName} {p.lastName}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {p.id} · {p.state} · {p.assignedTreatmentName}
                            </div>
                          </div>
                        </div>
                        <Badge variant={getStatusBadgeVariant(p.status)}>{p.status}</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.orders.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Orders
                  </div>
                  <div className="space-y-1">
                    {results.orders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => go(`/orders/${o.id}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--elevated)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ShoppingBag className="w-4 h-4 text-[#F5A623] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate tabular-nums">
                              {o.orderNumber || o.id} · {o.patientName}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {o.treatmentName} · {formatCurrency(o.amount)}
                            </div>
                          </div>
                        </div>
                        <Badge variant={getStatusBadgeVariant(o.status)}>{o.status}</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.leads.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Leads
                  </div>
                  <div className="space-y-1">
                    {results.leads.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => go('/leads')}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--elevated)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <UserPlus className="w-4 h-4 text-[#F5A623] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate">
                              {l.name}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {l.source} · {l.interestedTreatmentName}
                            </div>
                          </div>
                        </div>
                        <Badge variant={getStatusBadgeVariant(l.stage)}>{l.stage}</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.treatments.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Treatments
                  </div>
                  <div className="space-y-1">
                    {results.treatments.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => go(`/treatments/${t.id}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--elevated)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FlaskConical className="w-4 h-4 text-[#F5A623] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate">
                              {t.name}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {t.category} · {formatCurrency(t.monthlyPrice)}/mo
                            </div>
                          </div>
                        </div>
                        <Badge variant={t.active ? 'success' : 'neutral'}>
                          {t.active ? 'Active' : 'Paused'}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.pharmacies.length > 0 && (
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[var(--muted)]">
                    Pharmacies
                  </div>
                  <div className="space-y-1">
                    {results.pharmacies.map((ph) => (
                      <button
                        key={ph.id}
                        type="button"
                        onClick={() => go(`/pharmacies/${ph.id}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--elevated)] transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Building2 className="w-4 h-4 text-[#F5A623] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[var(--text)] truncate">
                              {ph.name}
                            </div>
                            <div className="text-xs text-[var(--muted)] truncate">
                              {ph.city}, {ph.state} · {ph.licensedStates.length} states
                            </div>
                          </div>
                        </div>
                        <Badge variant={getStatusBadgeVariant(ph.status)}>{ph.status}</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--elevated)]/40 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>Press Esc to close</span>
              <span>BECOMING Global Directory</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
