import React, { useMemo, useRef, useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  // Activity,
  Bell,
  Building2,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Command,
  CreditCard,
  FlaskConical,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Stethoscope,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { BrandLogo } from '../components/BrandLogo';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Tooltip } from '../components/ui/Tooltip';
import { CommandPalette } from '../components/ui/CommandPalette';
import { DEMO_USERS } from '../data/mockData';
import type { ModuleKey } from '../types';
import { cn, formatRelativeTime } from '../utils/format';
import { fetchAdminOrders } from '../api/orders';

interface NavConfig {
  label: string;
  path: string;
  module: ModuleKey;
  icon: React.ReactNode;
  badgeCount?: number;
}

export const PortalLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const setCommandPaletteOpen = useAppStore((s) => s.setCommandPaletteOpen);

  const currentUser = useAppStore((s) => s.currentUser);
  const can = useAppStore((s) => s.can);
  const switchRole = useAppStore((s) => s.switchRole);
  const logout = useAppStore((s) => s.logout);
  const settings = useAppStore((s) => s.settings);

  const leads = useAppStore((s) => s.leads);
  const alerts = useAppStore((s) => s.alerts);
  const messageThreads = useAppStore((s) => s.messageThreads);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pendingOrderCount, setPendingOrderCount] = useState(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (currentUser?.portal === 'affiliate' || currentUser?.role === 'affiliate') {
      navigate('/affiliate', { replace: true });
    }
    if (currentUser?.portal === 'patient' || currentUser?.role === 'patient') {
      navigate('/patient', { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    if (currentUser?.portal === 'affiliate' || currentUser?.role === 'affiliate') return;
    if (currentUser?.portal === 'patient' || currentUser?.role === 'patient') return;
    if (!can('orders', 'view')) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchAdminOrders();
        if (!cancelled) {
          setPendingOrderCount(
            res.data.filter((o) => o.status === 'Pending' || o.status === 'Under Review').length
          );
        }
      } catch {
        if (!cancelled) setPendingOrderCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser, can, location.pathname]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const newLeadCount = leads.filter((l) => l.stage === 'New').length;
  const openAlertCount = alerts.filter((a) => a.status === 'open').length;
  const unreadMessageCount = messageThreads.reduce((sum, t) => sum + t.unread, 0);
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const navItems: NavConfig[] = useMemo(() => {
    const all: NavConfig[] = [
      { label: 'Dashboard', path: '/dashboard', module: 'dashboard', icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
      // Command Center is hidden until live ops alerts are wired.
      // {
      //   label: 'Command Center',
      //   path: '/command-center',
      //   module: 'command_center',
      //   icon: <Activity className="w-[18px] h-[18px]" />,
      //   badgeCount: openAlertCount,
      // },
      { label: 'Patients', path: '/patients', module: 'patients', icon: <Users className="w-[18px] h-[18px]" /> },
      {
        label: 'Leads',
        path: '/leads',
        module: 'leads',
        icon: <UserPlus className="w-[18px] h-[18px]" />,
        badgeCount: newLeadCount,
      },
      {
        label: 'Product orders',
        path: '/orders',
        module: 'orders',
        icon: <ShoppingBag className="w-[18px] h-[18px]" />,
        badgeCount: pendingOrderCount,
      },
      {
        label: 'Treatments & Meds',
        path: '/treatments',
        module: 'treatments',
        icon: <FlaskConical className="w-[18px] h-[18px]" />,
      },
      { label: 'Pharmacies', path: '/pharmacies', module: 'pharmacies', icon: <Building2 className="w-[18px] h-[18px]" /> },
      { label: 'Partners', path: '/partners', module: 'partners', icon: <Handshake className="w-[18px] h-[18px]" /> },
      {
        label: 'Providers',
        path: '/providers',
        module: 'providers',
        icon: <Stethoscope className="w-[18px] h-[18px]" />,
      },
      {
        label: 'Messenger',
        path: '/messenger',
        module: 'messenger',
        icon: <MessageSquare className="w-[18px] h-[18px]" />,
        badgeCount: unreadMessageCount,
      },
      { label: 'Payments', path: '/payments', module: 'payments', icon: <CreditCard className="w-[18px] h-[18px]" /> },
      { label: 'Settings', path: '/settings', module: 'settings', icon: <Settings className="w-[18px] h-[18px]" /> },
    ];
    return all.filter((item) => can(item.module, 'view'));
  }, [can, openAlertCount, newLeadCount, pendingOrderCount, unreadMessageCount]);

  // Dynamic Breadcrumb
  const breadcrumbs = useMemo(() => {
    const segs = location.pathname.split('/').filter(Boolean);
    if (segs.length === 0 || (segs.length === 1 && segs[0] === 'dashboard')) {
      return [{ label: 'Dashboard', path: '/dashboard' }];
    }
    const map: Record<string, string> = {
      'command-center': 'Command Center',
      patients: 'Patients',
      leads: 'Leads',
      orders: 'Product orders',
      treatments: 'Treatments & Medications',
      pharmacies: 'Pharmacies',
      partners: 'Partners',
      providers: 'Providers',
      messenger: 'Messenger',
      payments: 'Payments',
      settings: 'Settings',
      new: 'New',
    };
    return segs.map((seg, idx) => ({
      label: map[seg] || seg,
      path: '/' + segs.slice(0, idx + 1).join('/'),
    }));
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full">
      {/* Logo Header */}
      <div
        className={cn(
          'h-[68px] flex items-center border-b border-[var(--border)] px-4 shrink-0',
          isCompact ? 'justify-center' : 'justify-between'
        )}
      >
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="focus:outline-none cursor-pointer"
          aria-label="Go to BECOMING Dashboard"
        >
          <BrandLogo compact={isCompact} size="sm" customLogoUrl={settings.customLogoDataUrl} />
        </button>

        {!isCompact && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="hidden lg:flex w-8 h-8 rounded-md items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Expand toggle when collapsed */}
      {isCompact && (
        <div className="hidden lg:flex justify-center pt-3">
          <Tooltip content="Expand sidebar" side="right">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {navItems.map((item) => {
          const isActive =
            item.path === '/dashboard'
              ? location.pathname === '/dashboard'
              : location.pathname.startsWith(item.path);

          const linkContent = (
            <NavLink
              to={item.path}
              className={cn(
                'relative flex items-center gap-3 rounded-lg transition-colors group select-none',
                isCompact ? 'justify-center h-11 w-11 mx-auto' : 'px-3.5 py-2.5',
                isActive
                  ? 'text-[var(--text)] font-medium'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)]/70'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  transition={{ type: 'spring', stiffness: 340, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--accent)_22%,transparent)]"
                />
              )}
              {isActive && !isCompact && (
                <motion.span
                  layoutId="sidebar-active-gold-bar"
                  transition={{ type: 'spring', stiffness: 340, damping: 30 }}
                  className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent)]"
                />
              )}
              <span
                className={cn(
                  'relative z-10 shrink-0 transition-colors',
                  isActive ? 'text-[var(--accent)]' : 'group-hover:text-[var(--text)]'
                )}
              >
                {item.icon}
              </span>
              {!isCompact && (
                <>
                  <span className="relative z-10 text-sm truncate flex-1">{item.label}</span>
                  {item.badgeCount !== undefined && item.badgeCount > 0 && (
                    <span className="relative z-10 px-2 py-0.5 text-[11px] font-semibold tabular-nums rounded-full bg-[var(--primary)] text-[#16120B]">
                      {item.badgeCount}
                    </span>
                  )}
                </>
              )}
              {isCompact && item.badgeCount !== undefined && item.badgeCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--accent)]" />
              )}
            </NavLink>
          );

          return (
            <div key={item.path}>
              {isCompact ? (
                <Tooltip
                  content={
                    item.badgeCount ? `${item.label} (${item.badgeCount})` : item.label
                  }
                  side="right"
                >
                  {linkContent}
                </Tooltip>
              ) : (
                linkContent
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Profile Card */}
      {currentUser && (
        <div className="p-3 border-t border-[var(--border)] shrink-0">
          {isCompact ? (
            <div className="flex flex-col items-center gap-2">
              <Tooltip content={`${currentUser.name} (${currentUser.roleLabel})`} side="right">
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="cursor-pointer"
                >
                  <Avatar name={currentUser.name} initials={currentUser.avatarInitials} gold size="sm" />
                </button>
              </Tooltip>
              <Tooltip content="Sign out" side="right">
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[#FF5C6C] hover:bg-[#FF5C6C]/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </Tooltip>
            </div>
          ) : (
            <div className="rounded-lg bg-[var(--elevated)]/70 border border-[var(--border)] p-3">
              <div className="flex items-center gap-2.5">
                <Avatar name={currentUser.name} initials={currentUser.avatarInitials} gold size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--text)] truncate">
                    {currentUser.name}
                  </div>
                  <div className="mt-0.5">
                    <Badge variant="gold" className="text-[10px] py-0 px-1.5">
                      {currentUser.roleLabel}
                    </Badge>
                  </div>
                </div>
                <Tooltip content="Sign out" side="top">
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[#FF5C6C] hover:bg-[#FF5C6C]/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </Tooltip>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="h-screen overflow-hidden flex bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Animated Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 80 : 280 }}
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className="hidden lg:block shrink-0 bg-[var(--surface)] border-r border-[var(--border)] h-full z-30 overflow-hidden"
      >
        {renderSidebarContent(collapsed)}
      </motion.aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)]"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 p-2 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 min-h-0 flex flex-col min-w-0">
        {/* Top Bar — fixed within shell, does not scroll */}
        <header className="shrink-0 z-20 h-[68px] glass-surface border-b border-[var(--border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--elevated)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--muted)] hidden sm:inline">BECOMING</span>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.path}>
                  <span className="text-[var(--muted)]/50 hidden sm:inline">/</span>
                  <button
                    type="button"
                    onClick={() => navigate(crumb.path)}
                    className={cn(
                      'truncate cursor-pointer transition-colors',
                      idx === breadcrumbs.length - 1
                        ? 'font-semibold text-[var(--text)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    )}
                  >
                    {crumb.label}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Command Palette Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open global search"
              className="h-9 px-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--elevated)] text-xs text-[var(--muted)] flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[var(--muted)]" />
              <span className="hidden md:inline whitespace-nowrap">Search patients, orders, leads...</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] text-[10px] font-medium text-[var(--muted)]">
                <Command className="w-2.5 h-2.5" />K
              </kbd>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="w-9 h-9 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--elevated)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-lg bg-[var(--elevated)] border border-[var(--border)] hover:border-[var(--border)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-[340px] max-w-[90vw] rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--text)]">Notifications</span>
                      {unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={cn(
                            'w-full px-4 py-3 text-left hover:bg-[var(--elevated)]/70 transition-colors flex items-start gap-3 cursor-pointer',
                            !n.read && 'bg-[var(--accent)]/5'
                          )}
                        >
                          <span
                            className={cn(
                              'mt-1.5 w-2 h-2 rounded-full shrink-0',
                              !n.read ? 'bg-[var(--accent)]' : 'bg-transparent border border-[var(--border)]'
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[var(--text)] truncate">
                              {n.title}
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--muted)] line-clamp-2">
                              {n.message}
                            </p>
                            <div className="mt-1 text-[11px] text-[var(--muted)]">
                              {formatRelativeTime(n.timestamp)}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                    {/* Command Center is hidden until live ops alerts are wired. */}
                    {/*
                    <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--elevated)]/40 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/command-center');
                        }}
                        className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        Open Command Center
                      </button>
                    </div>
                    */}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile & Role Switcher Menu */}
            {currentUser && (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  aria-label="Account and role switcher"
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-lg hover:bg-[var(--elevated)] transition-colors cursor-pointer"
                >
                  <Avatar name={currentUser.name} initials={currentUser.avatarInitials} gold size="sm" />
                  <div className="hidden sm:block text-left">
                    <div className="text-xs font-semibold text-[var(--text)] leading-tight whitespace-nowrap">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] leading-tight whitespace-nowrap">
                      {currentUser.roleLabel}
                    </div>
                  </div>
                </button>

                <AnimatePresence>
                  {profileMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-64 rounded-[14px] bg-[var(--surface)] border border-[var(--border)] shadow-2xl py-2 z-40"
                    >
                      <div className="px-3.5 py-2 border-b border-[var(--border)]">
                        <div className="text-xs font-semibold text-[var(--text)]">
                          {currentUser.name}
                        </div>
                        <div className="text-[11px] text-[var(--muted)] truncate">
                          {currentUser.email}
                        </div>
                      </div>

                      <div className="px-3.5 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                        <Shield className="w-3 h-3 text-[var(--accent)]" />
                        Demo Role Switcher
                      </div>
                      <div className="px-1.5 space-y-0.5">
                        {DEMO_USERS.map((u) => {
                          const active = u.role === currentUser.role;
                          return (
                            <button
                              key={u.role}
                              type="button"
                              onClick={() => {
                                switchRole(u.role);
                                setProfileMenuOpen(false);
                              }}
                              className={cn(
                                'w-full px-2.5 py-2 rounded-md text-left flex items-center justify-between text-xs transition-colors cursor-pointer',
                                active
                                  ? 'bg-[var(--accent)]/14 text-[var(--accent)] font-semibold'
                                  : 'text-[var(--text)] hover:bg-[var(--elevated)]'
                              )}
                            >
                              <span>{u.roleLabel}</span>
                              {active && <span className="text-[10px]">Active</span>}
                            </button>
                          );
                        })}
                      </div>

                      <div className="my-1.5 border-t border-[var(--border)]" />
                      <div className="px-1.5 space-y-0.5">
                        {can('settings', 'view') && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              navigate('/settings');
                            }}
                            className="w-full px-2.5 py-2 rounded-md text-left text-xs text-[var(--text)] hover:bg-[var(--elevated)] flex items-center gap-2 cursor-pointer"
                          >
                            <Settings className="w-3.5 h-3.5 text-[var(--muted)]" />
                            Platform Settings
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full px-2.5 py-2 rounded-md text-left text-xs text-[#FF5C6C] hover:bg-[#FF5C6C]/10 flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out / Login View
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport — only this region scrolls */}
        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette />
    </div>
  );
};
