import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LuShoppingBag,
  LuUser,
  LuMenu,
  LuX,
  LuSearch,
  LuChevronDown,
  LuLogOut,
  LuPackage,
  LuShield,
  LuArrowUpRight,
} from 'react-icons/lu';
import { useAuthStore, useCartStore } from '../store';
import { authAPI, productsAPI } from '../api';
import { MEGA_MENU_GROUPS } from '../constants/categories';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import Modal from './ui/Modal';
import CartDrawer from './CartDrawer';
import toast from 'react-hot-toast';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuthStore();
  const itemCount = useCartStore((s) => s.getItemCount());

  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const megaRef = useRef(null);
  const accountRef = useRef(null);
  const searchInputRef = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  // Global Cmd+K / Ctrl+K shortcut for instant search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click handlers
  useEffect(() => {
    const onClickOutside = (e) => {
      if (megaRef.current && !megaRef.current.contains(e.target)) {
        setMegaOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  // Debounced live product search
  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await productsAPI.getAll({ search: q, limit: 6 });
        setSearchResults(res.products || res.data || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // clear local state regardless
    }
    logout();
    setAccountMenuOpen(false);
    toast.success('Signed out');
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-grid">
        <div className="max-w-rail mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Left: Mobile menu + Architectural Wordmark */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center text-ink hover:bg-surface rounded-control cursor-pointer"
            >
              <LuMenu className="w-5 h-5" aria-hidden="true" />
            </button>

            <Link
              to="/"
              aria-label="VYBE Home"
              className="inline-flex items-center gap-2.5 group focus-visible:outline-vermilion"
            >
              <span className="w-7 h-7 bg-ink text-canvas font-display font-bold text-sm inline-flex items-center justify-center border border-grid group-hover:bg-vermilion group-hover:border-vermilion group-hover:text-white transition-colors">
                V
              </span>
              <span className="font-display font-bold text-xl tracking-tight text-ink">
                VYBE
              </span>
              <span className="hidden xl:inline font-mono text-[10px] uppercase tracking-widest text-ink-muted border-l border-subtle pl-2.5">
                BD · ARCHIVAL
              </span>
            </Link>
          </div>

          {/* Center: Swiss Primary Navigation (max 6 top-level items) */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {/* Mega-menu trigger */}
            <div ref={megaRef} className="relative">
              <button
                type="button"
                aria-expanded={megaOpen}
                onClick={() => setMegaOpen((prev) => !prev)}
                className={`min-h-[44px] px-3.5 text-sm font-medium inline-flex items-center gap-1.5 rounded-control transition-colors cursor-pointer ${
                  megaOpen ? 'bg-ink text-canvas' : 'text-ink-secondary hover:text-ink hover:bg-surface'
                }`}
              >
                <span>Collections</span>
                <LuChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${megaOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {megaOpen && (
                <div className="fixed left-0 right-0 top-[calc(38px+64px)] z-50 border-b border-grid bg-canvas shadow-frame">
                  <div className="max-w-rail mx-auto px-6 py-7 grid grid-cols-12 gap-6">
                    {MEGA_MENU_GROUPS.map((grp) => (
                      <div key={grp.group} className="col-span-3 border-r border-subtle pr-4 last:border-r-0">
                        <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-3 font-semibold">
                          {grp.group}
                        </p>
                        <ul className="grid grid-cols-1 gap-1 max-h-[300px] overflow-y-auto">
                          {grp.items.map((item) => (
                            <li key={item.value}>
                              <Link
                                to={`/products?category=${item.value}`}
                                onClick={() => setMegaOpen(false)}
                                className="flex items-center justify-between py-1.5 px-2 text-sm text-ink-secondary hover:text-ink hover:bg-surface rounded-control transition-colors"
                              >
                                <span>{item.label}</span>
                                <LuArrowUpRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}

                    {/* Featured Editions Column */}
                    <div className="col-span-3 flex flex-col gap-3">
                      <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted font-semibold">
                        Special Exhibitions
                      </p>
                      <Link
                        to="/solar-wobbler"
                        onClick={() => setMegaOpen(false)}
                        className="p-3 border border-subtle hover:border-grid bg-surface transition-colors block"
                      >
                        <span className="font-mono text-[10px] uppercase tracking-widest text-vermilion block">
                          Kinetic Desk Art
                        </span>
                        <span className="font-display text-base font-bold text-ink">
                          Solar Wobbler
                        </span>
                      </Link>
                      <Link
                        to="/home-decor"
                        onClick={() => setMegaOpen(false)}
                        className="p-3 border border-subtle hover:border-grid bg-surface transition-colors block"
                      >
                        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted block">
                          Framed Canvases
                        </span>
                        <span className="font-display text-base font-bold text-ink">
                          Home Decor
                        </span>
                      </Link>
                      <Link
                        to="/customize"
                        onClick={() => setMegaOpen(false)}
                        className="p-3 border border-grid bg-ink text-canvas hover:bg-vermilion hover:border-vermilion transition-colors block"
                      >
                        <span className="font-mono text-[10px] uppercase tracking-widest opacity-80 block">
                          300 GSM Bespoke
                        </span>
                        <span className="font-display text-base font-bold">
                          Custom Print Studio →
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/products"
              className={`min-h-[44px] px-3.5 text-sm font-medium inline-flex items-center rounded-control transition-colors ${
                isActive('/products') ? 'text-vermilion font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface'
              }`}
            >
              All Posters
            </Link>

            <Link
              to="/customize"
              className={`min-h-[44px] px-3.5 text-sm font-medium inline-flex items-center rounded-control transition-colors ${
                isActive('/customize') ? 'text-vermilion font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface'
              }`}
            >
              Custom Studio
            </Link>

            <Link
              to="/solar-wobbler"
              className={`min-h-[44px] px-3.5 text-sm font-medium inline-flex items-center rounded-control transition-colors ${
                isActive('/solar-wobbler') ? 'text-vermilion font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface'
              }`}
            >
              Solar Wobbler
            </Link>

            <Link
              to="/my-orders"
              className={`min-h-[44px] px-3.5 text-sm font-medium inline-flex items-center rounded-control transition-colors ${
                isActive('/my-orders') ? 'text-vermilion font-semibold' : 'text-ink-secondary hover:text-ink hover:bg-surface'
              }`}
            >
              Orders
            </Link>
          </nav>

          {/* Right: Command Search, Account, Cart Drawer */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search posters (Command+K)"
              className="min-h-[44px] min-w-[44px] md:px-3 inline-flex items-center justify-center gap-2 border border-subtle hover:border-grid bg-surface/70 rounded-control text-ink-secondary hover:text-ink transition-colors cursor-pointer"
            >
              <LuSearch className="w-4 h-4" aria-hidden="true" />
              <span className="hidden md:inline text-xs font-mono">Search</span>
              <kbd className="hidden xl:inline font-mono text-[10px] px-1.5 py-0.5 bg-canvas border border-subtle text-ink-muted">
                ⌘K
              </kbd>
            </button>

            {/* Account */}
            <div ref={accountRef} className="relative">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    aria-expanded={accountMenuOpen}
                    aria-label="Account menu"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 border border-subtle hover:border-grid rounded-control text-ink hover:bg-surface cursor-pointer"
                  >
                    <LuUser className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden md:inline text-xs font-mono uppercase tracking-wider max-w-[80px] truncate">
                      {user?.name?.split(' ')[0] || 'Account'}
                    </span>
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-elevated border border-grid shadow-frame z-50 py-1">
                      <div className="px-4 py-2.5 border-b border-subtle">
                        <p className="text-sm font-semibold text-ink truncate">{user?.name || 'Collector'}</p>
                        <p className="font-mono text-[11px] text-ink-muted truncate">{user?.email || user?.phone}</p>
                      </div>
                      {user?.role === 'admin' && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-vermilion font-medium hover:bg-surface"
                        >
                          <LuShield className="w-4 h-4" aria-hidden="true" />
                          <span>Admin Ops Suite</span>
                        </Link>
                      )}
                      <Link
                        to="/account"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-surface"
                      >
                        <LuUser className="w-4 h-4" aria-hidden="true" />
                        <span>Account Profile</span>
                      </Link>
                      <Link
                        to="/my-orders"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-surface"
                      >
                        <LuPackage className="w-4 h-4" aria-hidden="true" />
                        <span>My Orders</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-status-danger hover:bg-surface border-t border-subtle cursor-pointer"
                      >
                        <LuLogOut className="w-4 h-4" aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  to="/login"
                  aria-label="Sign in"
                  className="min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 border border-subtle hover:border-grid rounded-control text-ink hover:bg-surface"
                >
                  <LuUser className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden md:inline text-xs font-mono uppercase tracking-wider">Login</span>
                </Link>
              )}
            </div>

            {/* Cart Drawer Trigger */}
            <button
              type="button"
              data-cart-target="true"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag, ${itemCount} items`}
              className="relative min-w-[44px] min-h-[44px] px-3 inline-flex items-center justify-center gap-2 bg-ink text-canvas hover:bg-vermilion rounded-control transition-colors cursor-pointer"
            >
              <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold tabular-nums">{itemCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer — unmounted when closed */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-[86%] max-w-sm h-full bg-canvas border-r border-grid flex flex-col">
            <div className="px-4 h-16 border-b border-grid flex items-center justify-between">
              <span className="font-display font-bold text-lg tracking-tight">VYBE ARCHIVE</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-ink hover:bg-surface"
              >
                <LuX className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              <div className="flex flex-col divide-y divide-subtle border border-subtle">
                {[
                  { label: 'All Posters', to: '/products' },
                  { label: 'Custom Studio', to: '/customize' },
                  { label: 'Solar Wobbler', to: '/solar-wobbler' },
                  { label: 'Home Decor', to: '/home-decor' },
                  { label: 'Track Orders', to: '/my-orders' },
                  ...(user?.role === 'admin' ? [{ label: 'Admin Ops Suite', to: '/admin' }] : []),
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="min-h-[48px] px-4 flex items-center justify-between font-display font-semibold text-base text-ink hover:bg-surface"
                  >
                    <span>{item.label}</span>
                    <LuArrowUpRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  </Link>
                ))}
              </div>

              {MEGA_MENU_GROUPS.map((grp) => (
                <div key={grp.group}>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
                    {grp.group}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.items.map((item) => (
                      <Link
                        key={item.value}
                        to={`/products?category=${item.value}`}
                        className="px-3 py-2 text-xs font-mono border border-subtle bg-surface text-ink hover:border-grid"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Command Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search Archive"
        subtitle="Instant Catalog Lookup · 33 Categories"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Anime, Messi, F1, Cat Posters, Hyper Beast..."
            aria-label="Search posters"
            className="flex-1 min-h-[44px] px-3.5 bg-canvas border border-grid text-ink placeholder:text-ink-muted text-sm rounded-control"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 bg-vermilion text-white font-mono text-xs uppercase tracking-wider font-semibold rounded-control cursor-pointer hover:bg-vermilion-hover"
          >
            Search
          </button>
        </form>

        {searching && (
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted py-4">
            Searching archive...
          </p>
        )}

        {!searching && searchResults.length > 0 && (
          <div className="divide-y divide-subtle border border-subtle">
            {searchResults.map((p) => (
              <Link
                key={p._id}
                to={`/products/${p._id}`}
                onClick={() => setSearchOpen(false)}
                className="flex items-center gap-3 p-2.5 hover:bg-surface transition-colors"
              >
                <img
                  src={optimizeCloudinaryUrl(
                    p.images?.[0]?.urls?.thumbnail || p.images?.[0]?.url || '',
                    'thumbnail'
                  )}
                  alt={p.name}
                  className="w-11 h-14 object-cover border border-subtle bg-muted-bg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-display text-sm font-semibold text-ink truncate">{p.name}</p>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    {p.category}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                  ৳{Number(p.basePrice || 0).toLocaleString('en-BD')}
                </span>
              </Link>
            ))}
          </div>
        )}

        {!searching && searchQuery.trim() && searchResults.length === 0 && (
          <p className="text-sm text-ink-muted py-4">
            No matches for &ldquo;{searchQuery}&rdquo;. Press Enter to search full catalog.
          </p>
        )}

        {!searchQuery.trim() && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
              Quick Collections
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['anime', 'football', 'f1', 'cat-posters', 'hyper-beast', 'cars', 'movies'].map((cat) => (
                <Link
                  key={cat}
                  to={`/products?category=${cat}`}
                  onClick={() => setSearchOpen(false)}
                  className="px-3 py-1.5 border border-subtle bg-surface text-xs font-mono uppercase tracking-wider hover:border-grid"
                >
                  {cat.replace('-', ' ')}
                </Link>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
