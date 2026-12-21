import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BrandLogo } from '../components/BrandLogo';
import { Avatar } from '../components/ui/Avatar';
import { cn } from '../utils/format';

const NAV = [
  { label: 'Dashboard', path: '/patient', icon: LayoutDashboard, end: true },
  { label: 'Products', path: '/patient/products', icon: Package },
  { label: 'Orders', path: '/patient/orders', icon: ShoppingBag },
  { label: 'Transactions', path: '/patient/transactions', icon: CreditCard },
  { label: 'Settings', path: '/patient/settings', icon: Settings },
];

export const PatientLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.currentUser);
  const logout = useAppStore((s) => s.logout);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!currentUser) return;
    const isPatient = currentUser.portal === 'patient' || currentUser.role === 'patient';
    if (!isPatient) {
      const isAffiliate = currentUser.portal === 'affiliate' || currentUser.role === 'affiliate';
      navigate(isAffiliate ? '/affiliate' : '/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const pageTitle =
    NAV.find((item) => (item.end ? location.pathname === item.path : location.pathname.startsWith(item.path)))
      ?.label || 'Patient portal';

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
            Patient portal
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
                name={currentUser?.name || 'Patient'}
                initials={currentUser?.avatarInitials || 'PT'}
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
          <Outlet />
        </main>
      </div>
    </div>
  );
};
