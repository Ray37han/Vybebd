import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LuPackage,
  LuShoppingBag,
  LuSearch,
  LuChevronDown,
  LuCopy,
  LuCheck,
  LuTruck,
  LuMapPin,
  LuCreditCard,
  LuBan,
} from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa';
import { ordersAPI } from '../api';
import SEOHead from '../components/SEOHead';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import {
  loadCustomerOrders,
  orderStats,
  whatsappLink,
  STAGES,
  STAGE_LABEL,
  STATUS_BADGE,
} from '../utils/customerOrders';
import toast from 'react-hot-toast';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

const fmtDate = (d, withTime = false) =>
  new Date(d).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });

const taka = (n) => `৳${Number(n || 0).toLocaleString('en-BD')}`;

function Stepper({ status }) {
  if (status === 'cancelled') {
    return (
      <p className="font-mono text-xs uppercase tracking-wider text-status-danger flex items-center gap-2">
        <LuBan className="w-4 h-4" aria-hidden="true" />
        <span>This order was cancelled</span>
      </p>
    );
  }
  const current = STAGES.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {STAGES.map((stage, idx) => {
        const done = idx <= current;
        return (
          <li key={stage} className="min-w-0" aria-current={idx === current ? 'step' : undefined}>
            <div className={`h-[3px] ${done ? 'bg-vermilion' : 'bg-subtle'}`} />
            <p
              className={`mt-1.5 font-mono text-[10px] uppercase tracking-wider truncate ${
                done ? 'text-ink font-semibold' : 'text-ink-muted'
              }`}
            >
              {STAGE_LABEL[stage]}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy to clipboard"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center border border-subtle hover:border-grid cursor-pointer"
    >
      {copied ? (
        <LuCheck className="w-3.5 h-3.5 text-status-success" aria-hidden="true" />
      ) : (
        <LuCopy className="w-3.5 h-3.5" aria-hidden="true" />
      )}
    </button>
  );
}

function OrderCard({ order, onCancel, cancelling }) {
  const [open, setOpen] = useState(false);
  const panelId = `order-panel-${order.key}`;
  const previews = order.items.slice(0, 4);
  const extra = order.items.length - previews.length;

  return (
    <article className="border border-subtle bg-canvas">
      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-sm font-bold text-ink truncate">#{order.number}</p>
          <p className="font-mono text-[11px] text-ink-muted mt-0.5">
            {fmtDate(order.createdAt)} · {order.items.length} item{order.items.length > 1 ? 's' : ''}
            {order.hasCustom ? ' · Custom print' : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant={STATUS_BADGE[order.status]}>{STAGE_LABEL[order.status]}</Badge>
          <span className="font-mono text-lg font-bold tabular-nums">{taka(order.total)}</span>
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {previews.map((item, idx) => (
            <div
              key={idx}
              className="relative w-14 h-[70px] bg-muted-bg border border-subtle overflow-hidden shrink-0"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] uppercase text-ink-muted text-center p-1">
                  No preview
                </span>
              )}
            </div>
          ))}
          {extra > 0 && (
            <span className="font-mono text-xs text-ink-muted tabular-nums">+{extra}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={panelId}
          className="min-h-[44px] px-4 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <span>{open ? 'Hide details' : 'Order details'}</span>
          <LuChevronDown
            className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {open && (
        <div id={panelId} className="border-t border-subtle bg-surface p-4 sm:p-5 space-y-6">
          <Stepper status={order.status} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Items */}
            <div className="lg:col-span-7 space-y-3">
              <h3 className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold">
                Items
              </h3>
              {order.items.map((item, idx) => (
                <div key={idx} className="border border-subtle bg-canvas p-3 flex gap-3">
                  <div className="relative w-16 h-20 bg-muted-bg border border-subtle shrink-0 overflow-hidden">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-semibold truncate">{item.name}</p>
                    <p className="font-mono text-[11px] text-ink-muted mt-0.5">
                      {[item.size, item.tier, item.frame && `Frame: ${item.frame}`]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>
                    <p className="font-mono text-[11px] text-ink-secondary mt-0.5 tabular-nums">
                      {item.quantity} × {taka(item.price)}
                    </p>
                    {item.textOverlay && (
                      <p className="font-mono text-[11px] text-ink-muted truncate">
                        Text: “{item.textOverlay}”
                      </p>
                    )}
                    {item.isCustom && item.customStatus && (
                      <Badge
                        className="mt-1.5"
                        variant={
                          item.customStatus === 'approved'
                            ? 'success'
                            : item.customStatus === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        Artwork: {item.customStatus}
                      </Badge>
                    )}
                    {item.rejectionReason && (
                      <p className="font-mono text-[11px] text-status-danger mt-1">
                        Reason: {item.rejectionReason}
                      </p>
                    )}
                    {item.productId && (
                      <Link
                        to={`/products/${item.productId}`}
                        className="font-mono text-[11px] uppercase tracking-wider text-vermilion hover:underline mt-1 inline-block"
                      >
                        Buy again
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Summary + delivery */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold mb-2">
                  Summary
                </h3>
                <dl className="font-mono text-sm tabular-nums space-y-1.5 border-y border-grid py-3">
                  <div className="flex justify-between text-ink-secondary">
                    <dt>Subtotal</dt>
                    <dd>{taka(order.subtotal || order.total - order.delivery)}</dd>
                  </div>
                  <div className="flex justify-between text-ink-secondary">
                    <dt>Delivery</dt>
                    <dd>{taka(order.delivery)}</dd>
                  </div>
                  <div className="flex justify-between text-ink font-bold pt-1.5 border-t border-subtle">
                    <dt>Total</dt>
                    <dd>{taka(order.total)}</dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2 text-sm">
                {order.address && (
                  <p className="flex items-start gap-2 text-ink-secondary">
                    <LuMapPin className="w-4 h-4 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{order.address}</span>
                  </p>
                )}
                {order.paymentMethod && (
                  <p className="flex items-center gap-2 text-ink-secondary">
                    <LuCreditCard className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                    <span>{order.paymentMethod}</span>
                  </p>
                )}
                {(order.courier || order.tracking) && (
                  <p className="flex items-center gap-2 text-ink-secondary flex-wrap">
                    <LuTruck className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                    <span>{order.courier || 'Courier'}</span>
                    {order.tracking && (
                      <>
                        <span className="font-mono text-xs text-ink">{order.tracking}</span>
                        <CopyButton value={order.tracking} />
                      </>
                    )}
                  </p>
                )}
              </div>

              {order.timeline.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold mb-2">
                    Timeline
                  </h3>
                  <ul className="space-y-2 border-l border-grid pl-4">
                    {[...order.timeline].reverse().map((t, idx) => (
                      <li key={idx} className="relative">
                        <span
                          className="absolute -left-[21px] top-1.5 w-2 h-2 bg-vermilion"
                          aria-hidden="true"
                        />
                        <p className="font-mono text-xs text-ink uppercase tracking-wider">
                          {String(t.status).replace(/_/g, ' ')}
                        </p>
                        <p className="font-mono text-[10px] text-ink-muted">
                          {t.at ? fmtDate(t.at, true) : ''}
                        </p>
                        {t.note && <p className="text-xs text-ink-secondary">{t.note}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-subtle">
            <a
              href={whatsappLink(`Hi VYBE! I need help with my order #${order.number}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <FaWhatsapp className="w-4 h-4 text-status-success shrink-0" aria-hidden="true" />
              <span>For more details, contact our WhatsApp</span>
            </a>
            {order.canCancel && (
              <Button
                variant="danger"
                size="sm"
                loading={cancelling}
                onClick={() => onCancel(order)}
              >
                <LuBan className="w-4 h-4" aria-hidden="true" />
                <span>Cancel order</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [cancellingKey, setCancellingKey] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setOrders(await loadCustomerOrders(ordersAPI));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => orderStats(orders), [orders]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      active: stats.active,
      delivered: stats.delivered,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    }),
    [orders, stats]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (tab === 'active' && ['delivered', 'cancelled'].includes(o.status)) return false;
      if (tab === 'delivered' && o.status !== 'delivered') return false;
      if (tab === 'cancelled' && o.status !== 'cancelled') return false;
      if (!q) return true;
      return (
        String(o.number).toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, tab, query]);

  const handleCancel = async (order) => {
    if (!window.confirm(`Cancel order #${order.number}? This cannot be undone.`)) return;
    setCancellingKey(order.key);
    try {
      await ordersAPI.cancel(order.rawId);
      toast.success('Order cancelled');
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel this order');
    } finally {
      setCancellingKey('');
    }
  };

  return (
    <>
      <SEOHead
        title="My Orders | VYBE Bangladesh"
        description="Track your poster orders and custom print approvals at VYBE."
        canonicalPath="/my-orders"
        noIndex
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <header className="p-6 sm:p-10 border-b border-grid bg-surface">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
              ORDER LEDGER · {orders.length} RECORD{orders.length === 1 ? '' : 'S'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">My Orders</h1>
          </header>

          {/* Stats */}
          <section
            aria-label="Order summary"
            className="grid grid-cols-2 lg:grid-cols-4 border-b border-grid divide-x divide-subtle"
          >
            {[
              { label: 'Total orders', value: stats.total },
              { label: 'In progress', value: stats.active },
              { label: 'Delivered', value: stats.delivered },
              { label: 'Total spend', value: taka(stats.spend) },
            ].map((s) => (
              <div key={s.label} className="p-4 sm:p-6">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  {s.label}
                </p>
                <p className="font-mono text-xl sm:text-2xl font-bold tabular-nums mt-1">
                  {loading ? '—' : s.value}
                </p>
              </div>
            ))}
          </section>

          {/* Toolbar */}
          <div className="p-4 sm:px-10 sm:py-5 border-b border-subtle flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div role="tablist" aria-label="Filter orders" className="flex flex-wrap gap-1.5">
              {TABS.map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.key)}
                    className={`min-h-[44px] px-3.5 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                      active
                        ? 'bg-ink text-canvas border-ink font-semibold'
                        : 'bg-canvas text-ink-secondary border-subtle hover:border-grid'
                    }`}
                  >
                    {t.label} ({counts[t.key]})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72">
              <label htmlFor="order-search" className="sr-only">
                Search orders
              </label>
              <LuSearch
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="order-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order # or product"
                className="w-full min-h-[44px] pl-9 pr-3 bg-canvas border border-subtle text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-10 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="border border-subtle bg-surface h-[150px] animate-pulse" />
              ))
            ) : error ? (
              <div className="p-12 text-center border border-subtle bg-surface">
                <p className="font-display text-xl font-bold mb-2">Couldn’t load your orders</p>
                <p className="text-sm text-ink-secondary mb-5">Check your connection and try again.</p>
                <Button variant="primary" onClick={load}>
                  Retry
                </Button>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 sm:p-20 text-center">
                <LuPackage className="w-12 h-12 text-ink-muted mx-auto mb-4" aria-hidden="true" />
                <h2 className="font-display text-2xl font-bold mb-2">No orders placed yet</h2>
                <p className="text-sm text-ink-secondary mb-6">
                  Browse 300 GSM archival posters or upload custom art in Studio.
                </p>
                <Link to="/products">
                  <Button variant="primary">
                    <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>Browse Catalog</span>
                  </Button>
                </Link>
              </div>
            ) : visible.length === 0 ? (
              <div className="p-12 text-center border border-subtle bg-surface font-mono text-xs uppercase tracking-wider text-ink-muted">
                No orders match this filter
              </div>
            ) : (
              visible.map((order) => (
                <OrderCard
                  key={order.key}
                  order={order}
                  onCancel={handleCancel}
                  cancelling={cancellingKey === order.key}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
