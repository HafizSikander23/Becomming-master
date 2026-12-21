import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  DollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BrandLogo } from '../components/BrandLogo';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../utils/format';
import * as affiliatePortalApi from '../api/affiliatePortal';
import type { Partner } from '../types';
import { SetupFeeCheckout } from '../components/affiliate/SetupFeeCheckout';
import { formatCurrency } from '../utils/format';

const NAV = [
  { label: 'Overview', path: '/affiliate', icon: LayoutDashboard, end: true },
  { label: 'Orders', path: '/affiliate/orders', icon: ShoppingBag },
  { label: 'Products', path: '/affiliate/products', icon: Package },
  { label: 'Revenue', path: '/affiliate/revenue', icon: DollarSign },
  { label: 'Storefront', path: '/affiliate/storefront', icon: Store },
  { label: 'Settings', path: '/affiliate/settings', icon: Settings },
];

export const AffiliateLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.currentUser);
  const logout = useAppStore((s) => s.logout);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [affiliate, setAffiliate] = useState<Partner | null>(null);
  const [affiliateReady, setAffiliateReady] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!currentUser) return;
    const isAffiliate =
      currentUser.portal === 'affiliate' || currentUser.role === 'affiliate';
    if (!isAffiliate) {
      const isPatient = currentUser.portal === 'patient' || currentUser.role === 'patient';
      navigate(isPatient ? '/patient' : '/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await affiliatePortalApi.fetchMyAffiliate();
        if (!cancelled) setAffiliate(res.data);
      } catch {
        if (!cancelled) setAffiliate(null);
      } finally {
        if (!cancelled) setAffiliateReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const pageTitle =
    NAV.find((n) => (n.end ? location.pathname === n.path : location.pathname.startsWith(n.path)))
      ?.label || 'Partner workspace';

  const [feeFallback, setFeeFallback] = useState(0);
  const setupUnpaid = affiliate?.setupFeePaid === false;
  const underReview = Boolean(affiliate && affiliate.status !== 'Active' && !setupUnpaid);
  const setupFee = affiliate?.setupFeeAmount || feeFallback;

  useEffect(() => {
    if (!setupUnpaid || affiliate?.setupFeeAmount) return;
    let cancelled = false;
    affiliatePortalApi
      .fetchAffiliateFees()
      .then((res) => {
        if (!cancelled) setFeeFallback(res.data.setupFee);
      })
      .catch(() => {
        if (!cancelled) setFeeFallback(1000);
      });
    return () => {
      cancelled = true;
    };
  }, [setupUnpaid, affiliate?.setupFeeAmount]);

  if (!affiliateReady) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--bg)] text-sm text-[var(--muted)]">
        Loading account…
      </div>
    );
  }

  if (underReview) {
    return (
      <div className="flex h-full flex-col bg-[var(--bg)] text-[var(--text)]">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border)] px-5">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm text-[var(--muted)] hover:text-[var(--text)]"
          >
            Sign out
          </button>
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">Account under review</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            {affiliate?.name || 'This account'} is under review. You can sign in after admin approval.
          </p>
        </main>
      </div>
    );
  }

  if (setupUnpaid) {
    return (
      <div className="flex h-full flex-col bg-[var(--bg)] text-[var(--text)]">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border)] px-5">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm text-[var(--muted)] hover:text-[var(--text)]"
          >
            Sign out
          </button>
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10">
          <h1 className="text-3xl font-semibold tracking-tight">Pay the setup fee</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            {affiliate?.name || 'This account'} cannot open the portal or storefront until the
            setup fee is paid{setupFee > 0 ? ` (${formatCurrency(setupFee)})` : ''}.
          </p>
          <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            {setupFee > 0 ? (
              <SetupFeeCheckout
                setupFee={setupFee}
                onPaid={() => {
                  setAffiliate((current) => (current ? { ...current, setupFeePaid: true } : current));
                }}
              />
            ) : (
              <p className="text-sm text-[var(--muted)]">Loading the setup fee…</p>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="h-full flex bg-[var(--bg)] text-[var(--text)]">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 border-r border-[var(--border)] bg-[var(--elevated)]/80 backdrop-blur-xl transition-transform lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col px-4 py-5">
          <div className="flex items-center justify-between px-1">
            <BrandLogo size="sm" />
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg hover:bg-[var(--bg)]"
              onClick={() => setMobileOpen(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-3 px-1 text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Affiliate portal
          </p>

          <nav className="mt-6 flex-1 space-y-1">
            {NAV.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'bg-[#F5A623]/12 text-[var(--text)] font-medium'
                      : 'text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]'
                  )
                }
              >
                <item.icon className="w-4 h-4 text-[#F5A623]" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-[var(--border)] pt-4">
            <div className="flex items-center gap-3 px-2 mb-3">
              <Avatar
                name={currentUser?.name || 'Affiliate'}
                initials={currentUser?.avatarInitials || 'AF'}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{currentUser?.name}</div>
                <div className="text-[11px] text-[var(--muted)] truncate">{currentUser?.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 backdrop-blur lg:px-6">
          <button
            type="button"
            className="lg:hidden rounded-lg p-2 hover:bg-[var(--elevated)]"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-sm font-medium text-[var(--text)]">{pageTitle}</div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {affiliate && affiliate.status !== 'Active' && (
            <div className="mb-5 rounded-xl border border-[#F5A623]/30 bg-[#F5A623]/10 px-4 py-3 text-sm text-[var(--text)]">
              Admin still needs to approve this account before the storefront can go live.
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
};
