import { Link, useNavigate } from 'react-router-dom';
import { LuMinus, LuPlus, LuTrash2, LuArrowRight, LuShoppingBag, LuSparkles } from 'react-icons/lu';
import Drawer from './ui/Drawer';
import Button from './ui/Button';
import ProtectedImage from './ProtectedImage';
import { useCartStore, useAuthStore } from '../store';
import { cartAPI } from '../api';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { getCartItemUnitPrice, calculateCartTotals } from '../utils/pricing';

function getBundleTier(count) {
  if (count >= 10) return { discountPct: 15, label: 'Gallery Collector (10+)', nextTarget: null, nextPct: null };
  if (count >= 5) return { discountPct: 10, label: 'Studio Set (5+)', nextTarget: 10, nextPct: 15 };
  if (count >= 2) return { discountPct: 5, label: 'Duo Pack (2+)', nextTarget: 5, nextPct: 10 };
  return { discountPct: 0, label: 'Single Print', nextTarget: 2, nextPct: 5 };
}

export default function CartDrawer({ open, onClose }) {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem } = useCartStore();
  const { isAuthenticated } = useAuthStore();

  const {
    validItems,
    totalItems: itemCount,
    subtotal,
    bundleDiscountAmount: bundleDiscount,
    total: netSubtotal,
  } = calculateCartTotals(items);
  const tier = getBundleTier(itemCount);
  const progressPct = Math.min(100, Math.round((itemCount / 10) * 100));

  const handleRemove = (itemId) => {
    if (isAuthenticated) {
      cartAPI.remove(itemId).catch(() => {});
    }
    removeItem(itemId);
  };

  const handleQuantityChange = (item, newQty) => {
    if (newQty <= 0) {
      handleRemove(item._id);
      return;
    }
    updateQuantity(item._id, newQty);
    if (isAuthenticated) {
      cartAPI.update(item._id, { quantity: newQty }).catch(() => {});
    }
  };

  const goToCheckout = () => {
    const productLabel =
      validItems.length === 1
        ? `${validItems[0].product?.name} – ${validItems[0].size || 'Standard'}${
            validItems[0].tier && validItems[0].tier !== 'Standard' ? ` (${validItems[0].tier})` : ''
          }`
        : `${validItems.length} items`;

    const qs = new URLSearchParams({
      name: productLabel,
      price: String(Math.round(netSubtotal)),
      qty: '1',
      fromCart: '1',
      ...(validItems.length === 1 && validItems[0].product?._id
        ? {
            productId: validItems[0].product._id,
            size: validItems[0].size || 'Standard',
            tier: validItems[0].tier || 'Standard',
          }
        : {}),
    });

    onClose?.();
    navigate(`/quick-checkout?${qs.toString()}`);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Bag (${itemCount})`}
      subtitle="VYBE · Order Manifest"
      widthClass="max-w-md"
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            {bundleDiscount > 0 && (
              <div className="flex items-center justify-between text-xs font-mono text-status-success">
                <span>Bundle Discount ({tier.discountPct}%)</span>
                <span className="tabular-nums">-৳{bundleDiscount.toLocaleString('en-BD')}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="font-mono uppercase tracking-wider text-ink-muted">Subtotal</span>
              <span className="font-mono text-lg font-bold tabular-nums text-ink">
                ৳{netSubtotal.toLocaleString('en-BD')}
              </span>
            </div>
            <p className="text-xs text-ink-muted font-mono">
              Delivery: Dhaka ৳100 · Outside Dhaka ৳140
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  onClose?.();
                  navigate('/cart');
                }}
                className="w-full"
              >
                View Bag
              </Button>
              <Button variant="primary" onClick={goToCheckout} className="w-full">
                <span>Checkout</span>
                <LuArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null
      }
    >
      <div className="mb-5 p-3.5 bg-surface border border-subtle">
        <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider mb-2">
          <span className="text-ink font-semibold">{tier.label}</span>
          {tier.nextTarget ? (
            <span className="text-vermilion tabular-nums">
              Add {tier.nextTarget - itemCount} for {tier.nextPct}% bundle off
            </span>
          ) : (
            <span className="text-status-success">Max 15% Bundle Active</span>
          )}
        </div>
        <div className="w-full h-1.5 bg-muted-bg overflow-hidden">
          <div
            className="h-full bg-vermilion transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center border border-subtle bg-surface/50 px-4">
          <LuShoppingBag className="w-8 h-8 text-ink-muted mx-auto mb-3" aria-hidden="true" />
          <p className="font-display text-lg font-semibold text-ink mb-1">Your bag is empty</p>
          <p className="text-sm text-ink-muted mb-5">
            Explore 300 GSM archival posters or upload your own print.
          </p>
          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              onClick={() => {
                onClose?.();
                navigate('/products');
              }}
            >
              Browse Catalog
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                onClose?.();
                navigate('/customize');
              }}
            >
              Custom Studio
            </Button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-subtle border-y border-subtle">
          {validItems.map((item) => {
            const unitPrice = getCartItemUnitPrice(item);
            const rawImg =
              item.customization?.uploadedImageUrl ||
              item.product?.images?.[0]?.urls?.thumbnail ||
              item.product?.images?.[0]?.urls?.medium ||
              item.product?.images?.[0]?.url ||
              '';
            const thumb = optimizeCloudinaryUrl(rawImg, 'thumbnail');

            return (
              <div key={item._id} className="py-4 flex gap-3.5">
                <div className="w-20 aspect-[3/4] bg-surface border border-subtle shrink-0 overflow-hidden">
                  <ProtectedImage
                    src={thumb}
                    alt={item.product?.name || 'Poster print'}
                    className="w-full h-full object-cover"
                    showWatermark={false}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.product?._id}`}
                        onClick={onClose}
                        className="font-display text-sm font-semibold text-ink hover:text-vermilion line-clamp-2"
                      >
                        {item.product?.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(item._id)}
                        aria-label={`Remove ${item.product?.name}`}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-ink-muted hover:text-status-danger cursor-pointer"
                      >
                        <LuTrash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted mt-1">
                      {item.size || 'Standard'} · {item.tier || 'Standard'} · {item.frame || 'No Frame'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-subtle bg-canvas">
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 inline-flex items-center justify-center text-ink hover:bg-surface cursor-pointer"
                      >
                        <LuMinus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuantityChange(item, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-9 inline-flex items-center justify-center text-ink hover:bg-surface cursor-pointer"
                      >
                        <LuPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      ৳{(unitPrice * item.quantity).toLocaleString('en-BD')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 p-3.5 border border-subtle bg-surface flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion flex items-center gap-1">
            <LuSparkles className="w-3 h-3" aria-hidden="true" />
            Kinetic Desk Add-on
          </p>
          <p className="font-display text-sm font-semibold text-ink truncate">
            Solar Wobbler — Zero Battery
          </p>
        </div>
        <Link
          to="/solar-wobbler"
          onClick={onClose}
          className="px-3 py-2 border border-grid text-xs font-mono uppercase tracking-wider text-ink hover:bg-ink hover:text-canvas transition-colors shrink-0"
        >
          Explore
        </Link>
      </div>
    </Drawer>
  );
}
