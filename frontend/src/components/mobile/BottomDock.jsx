import { Link, useLocation } from 'react-router-dom';
import { LuHouse, LuLayoutGrid, LuSparkles, LuShoppingBag, LuUser } from 'react-icons/lu';
import { useCartStore } from '../../store';

export default function BottomDock() {
  const location = useLocation();
  const itemCount = useCartStore((s) => s.getItemCount());

  const navItems = [
    { path: '/', label: 'Home', icon: LuHouse },
    { path: '/products', label: 'Catalog', icon: LuLayoutGrid },
    { path: '/customize', label: 'Custom', icon: LuSparkles },
    { path: '/cart', label: 'Cart', icon: LuShoppingBag, badge: itemCount },
    { path: '/account', label: 'Account', icon: LuUser },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-canvas border-t border-grid"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-vermilion font-semibold' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-2 right-2 h-[2px] bg-vermilion"
                />
              )}
              <div className="relative">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 bg-vermilion text-white font-mono text-[10px] font-bold flex items-center justify-center rounded-control tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
