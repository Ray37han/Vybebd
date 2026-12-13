import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { m } from 'framer-motion';
import {
  LuLayoutDashboard,
  LuTrendingUp,
  LuTruck,
  LuPackage,
  LuFileCheck,
  LuLayers,
  LuTags,
  LuUpload,
  LuImage,
  LuSparkles,
  LuUsers,
  LuExternalLink,
  LuSun,
  LuMoon,
  LuLogOut,
  LuMenu,
  LuX,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuSearch,
} from 'react-icons/lu';
import { useAuthStore } from '../../store';
import { authAPI, deliveryAPI } from '../../api';
import { useTheme } from '../../context/ThemeContext';
import { useAnalytics } from '../../context/AnalyticsContext';
import { EASE_EXPO_OUT } from '../../motion/motionTokens';
import SEOHead from '../SEOHead';
import Modal from '../ui/Modal';
import toast from 'react-hot-toast';

const NAV_GROUPS = [
  {
    group: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin', icon: LuLayoutDashboard },
      { label: 'Analytics', to: '/admin/analytics', icon: LuTrendingUp },
    ],
  },
  {
    group: 'Fulfillment',
    items: [
      { label: 'Delivery Pipeline', to: '/admin/orders', icon: LuTruck, badgeKey: 'pending' },
      { label: 'Custom Orders', to: '/admin/custom-orders', icon: LuPackage },
      { label: 'Custom Approvals', to: '/admin/custom-approvals', icon: LuFileCheck },
    ],
  },
  {
    group: 'Catalog & Merch',
    items: [
      { label: 'Products', to: '/admin/products', icon: LuLayers },
      { label: 'Categories', to: '/admin/categories', icon: LuTags },
      { label: 'Bulk Import', to: '/admin/bulk-import', icon: LuUpload },
      { label: 'Hero Items', to: '/admin/hero-items', icon: LuImage },
      { label: 'Featured Posters', to: '/admin/featured-posters', icon: LuSparkles },
    ],
  },
  {
    group: 'People',
    items: [{ label: 'Users', to: '/admin/users', icon: LuUsers }],
  },
];

const FLAT_COMMANDS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.group }))
);

export default function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { darkMode, toggleTheme } = useTheme();
  const { socket } = useAnalytics();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [liveVisitors, setLiveVisitors] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Global Cmd+K quick jump
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Join admin room on existing Socket.IO connection for live visitor telemetry
  useEffect(() => {
    const s = socket?.current;
    if (!s) return;

    const onCount = ({ count }) => setLiveVisitors(count);
    s.emit('join-admin');
    s.on('active-visitors', onCount);
    return () => {
      s.off('active-visitors', onCount);
    };
  }, [socket, location.pathname]);

  // Fetch pending pipeline orders badge once
  useEffect(() => {
    deliveryAPI
      .getOrders({ page: 1, limit: 1 })
      .then((res) => {
        const count = res?.statusCounts?.Pending ?? res?.summary?.pending ?? 0;
        setPendingCount(Number(count) || 0);
      })
      .catch(() => {});
  }, [location.pathname]);

  const currentNav = useMemo(
    () =>
      FLAT_COMMANDS.find((c) => c.to === location.pathname) || {
        label: 'Operations',
        group: 'Admin',
      },
    [location.pathname]
  );

  const filteredCommands = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return FLAT_COMMANDS;
    return FLAT_COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // ignore
    }
    logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="h-full flex flex-col bg-surface text-ink border-r border-grid">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-grid flex items-center justify-between gap-2 shrink-0">
        <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 bg-vermilion text-white font-display font-bold text-sm inline-flex items-center justify-center shrink-0">
            V
          </span>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display font-bold text-base tracking-tight leading-none truncate">
                VYBE OPS
              </p>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mt-0.5">
                ADMIN SUITE
              </p>
            </div>
          )}
        </Link>

        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-canvas border border-transparent hover:border-subtle cursor-pointer"
          >
            {collapsed ? (
              <LuPanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <LuPanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin sidebar"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-ink"
          >
            <LuX className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {NAV_GROUPS.map((grp) => (
          <div key={grp.group}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                {grp.group}
              </p>
            )}
            <ul className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                const badge = item.badgeKey === 'pending' && pendingCount > 0 ? pendingCount : null;

                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      title={collapsed && !isMobile ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[40px] px-2.5 py-2 flex items-center justify-between gap-2 text-sm rounded-control transition-colors ${
                        active
                          ? 'bg-ink text-canvas font-semibold'
                          : 'text-ink-secondary hover:text-ink hover:bg-canvas'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${active ? 'text-vermilion' : ''}`}
                          aria-hidden="true"
                        />
                        {(!collapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>
                      {badge && (!collapsed || isMobile) && (
                        <span className="px-1.5 py-0.5 bg-vermilion text-white font-mono text-[10px] font-bold rounded-control tabular-nums">
                          {badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Operator Profile */}
      <div className="p-3 border-t border-subtle bg-canvas space-y-2 shrink-0">
        {(!collapsed || isMobile) && (
          <div className="px-1">
            <p className="font-display text-xs font-bold truncate text-ink">{user?.name || 'Admin'}</p>
            <p className="font-mono text-[10px] text-ink-muted truncate">{user?.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[40px] px-2.5 border border-subtle hover:border-status-danger hover:text-status-danger font-mono text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <LuLogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SEOHead title={`${currentNav.label} · VYBE Admin Ops`} noIndex />

      <div className="min-h-screen flex bg-canvas text-ink">
        {/* Desktop Persistent Sidebar */}
        <aside
          className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
            collapsed ? 'w-[72px]' : 'w-64'
          }`}
        >
          <SidebarContent />
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileOpen(false);
            }}
          >
            <div className="w-72 h-full">
              <SidebarContent isMobile />
            </div>
          </div>
        )}

        {/* Right Ops Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Command Bar */}
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-canvas/95 backdrop-blur-md border-b border-grid flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center text-ink hover:bg-surface"
              >
                <LuMenu className="w-5 h-5" aria-hidden="true" />
              </button>

              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted truncate">
                  VYBE OPS / {currentNav.group}
                </p>
                <p className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
                  {currentNav.label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Live Socket.IO Visitors Pill */}
              <Link
                to="/admin/analytics"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 border border-subtle bg-surface font-mono text-[11px] uppercase tracking-wider"
              >
                <span className="w-2 h-2 bg-status-success inline-block animate-pulse" aria-hidden="true" />
                <span className="tabular-nums">
                  {liveVisitors !== null ? `${liveVisitors} Live` : 'Socket Live'}
                </span>
              </Link>

              {/* Cmd+K Quick Jump */}
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="min-h-[40px] px-3 border border-subtle hover:border-grid bg-surface inline-flex items-center gap-2 font-mono text-xs text-ink-secondary hover:text-ink cursor-pointer"
              >
                <LuSearch className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Jump</span>
                <kbd className="hidden lg:inline text-[10px] px-1 bg-canvas border border-subtle">⌘K</kbd>
              </button>

              {/* Light/Dark Ops Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Light/Dark Ops theme"
                className="min-w-[40px] min-h-[40px] border border-subtle hover:border-grid bg-surface inline-flex items-center justify-center cursor-pointer"
              >
                {darkMode ? (
                  <LuSun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <LuMoon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              {/* View Live Store */}
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 border border-grid bg-ink text-canvas hover:bg-vermilion hover:border-vermilion font-mono text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
              >
                <span className="hidden sm:inline">Store</span>
                <LuExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </header>

          {/* Main Admin View */}
          <m.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_EXPO_OUT }}
            className="flex-1 p-4 sm:p-6 lg:p-8"
          >
            {children}
          </m.div>
        </div>
      </div>

      {/* Admin Command Jump Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => {
          setCmdOpen(false);
          setCmdQuery('');
        }}
        title="Ops Quick Jump"
        subtitle="Navigate Admin Suites"
        maxWidth="max-w-lg"
      >
        <input
          type="search"
          autoFocus
          value={cmdQuery}
          onChange={(e) => setCmdQuery(e.target.value)}
          placeholder="Type route (Orders, Products, Analytics, Users...)"
          className="w-full min-h-[44px] px-3.5 mb-3 bg-canvas border border-grid text-sm rounded-control"
        />
        <div className="divide-y divide-subtle border border-subtle max-h-72 overflow-y-auto">
          {filteredCommands.map((cmd) => {
            const Icon = cmd.icon;
            return (
              <button
                key={cmd.to}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  setCmdQuery('');
                  navigate(cmd.to);
                }}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-surface text-left cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 text-vermilion" aria-hidden="true" />
                  <span className="font-display text-sm font-semibold">{cmd.label}</span>
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  {cmd.group}
                </span>
              </button>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
