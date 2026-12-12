import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LuPackage, LuShoppingBag } from 'react-icons/lu';
import { ordersAPI } from '../api';
import SEOHead from '../components/SEOHead';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import LoadingStore from '../components/LoadingStore';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import toast from 'react-hot-toast';

const STATUS_BADGE = {
  pending: 'warning',
  processing: 'info',
  printing: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'danger',
  rejected: 'danger',
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ordersAPI
      .getMyOrders()
      .then((res) => setOrders(res.data || res || []))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingStore text="Loading order ledger..." />;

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
          <div className="p-6 sm:p-10 border-b border-grid bg-surface">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
              ORDER LEDGER · {orders.length} RECORDS
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              My Orders
            </h1>
          </div>

          {orders.length === 0 ? (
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
          ) : (
            <div className="divide-y divide-subtle">
              {orders.map((order) => {
                const status = order.orderStatus || 'pending';
                return (
                  <div key={order._id} className="p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle pb-4">
                      <div>
                        <p className="font-mono text-xs text-ink-muted">
                          #{order.orderNumber || order._id.slice(-8).toUpperCase()} ·{' '}
                          {new Date(order.createdAt).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                        {order.trackingNumber && (
                          <p className="font-mono text-xs text-ink mt-1">
                            Tracking: {order.trackingNumber}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={STATUS_BADGE[status] || 'neutral'}>
                          {status.replace(/_/g, ' ')}
                        </Badge>
                        <span className="font-mono text-lg font-bold tabular-nums">
                          ৳{Number(order.pricing?.total || 0).toLocaleString('en-BD')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="border border-subtle bg-surface p-3 flex gap-3">
                          {item.image && (
                            <img
                              src={optimizeCloudinaryUrl(item.image, 'thumbnail')}
                              alt={item.name}
                              className="w-14 h-18 object-cover border border-subtle shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold truncate">{item.name}</p>
                            <p className="font-mono text-[11px] text-ink-muted mt-0.5">
                              {item.size} × {item.quantity} · ৳{item.price}
                            </p>
                            {item.customization?.status && (
                              <Badge
                                variant={
                                  item.customization.status === 'approved'
                                    ? 'success'
                                    : item.customization.status === 'rejected'
                                    ? 'danger'
                                    : 'warning'
                                }
                                className="mt-1.5"
                              >
                                Custom: {item.customization.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
