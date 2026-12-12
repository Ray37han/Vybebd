import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuTrash2, LuShoppingBag, LuArrowRight, LuMinus, LuPlus } from 'react-icons/lu';
import { useCartStore, useAuthStore } from '../store';
import { cartAPI } from '../api';
import { useAnalytics } from '../context/AnalyticsContext';
import SEOHead from '../components/SEOHead';
import Button from '../components/ui/Button';
import ProtectedImage from '../components/ProtectedImage';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import toast from 'react-hot-toast';

export default function Cart() {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const { trackEvent } = useAnalytics();

  const validItems = items.filter(
    (item) =>
      item?.product &&
      ((item.product.sizes && Array.isArray(item.product.sizes)) || item.product.basePrice != null)
  );

  const getVariantForCartItem = (item) => {
    const tier = item.tier || 'Standard';
    const sizes = item.product?.sizes || [];
    return (
      sizes.find((s) => s.name === item.size && (s.tier || 'Standard') === tier) ||
      sizes.find((s) => s.name === item.size && !s.tier) ||
      null
    );
  };

  const getItemPrice = (item) => {
    const hasSizes = item.product?.sizes?.length > 0;
    if (!hasSizes) return item.product?.basePrice || 0;
    const variant = getVariantForCartItem(item);
    return variant?.price || item.product?.basePrice || 0;
  };

  const { subtotal, totalItems, bundleDiscountPercent, bundleDiscountAmount, total } = useMemo(() => {
    const sub = validItems.reduce((sum, item) => sum + getItemPrice(item) * (item.quantity || 1), 0);
    const count = validItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

    let discountPercent = 0;
    if (count >= 10) discountPercent = 15;
    else if (count >= 5) discountPercent = 10;
    else if (count >= 2) discountPercent = 5;

    const discountAmount = (sub * discountPercent) / 100;
    return {
      subtotal: sub,
      totalItems: count,
      bundleDiscountPercent: discountPercent,
      bundleDiscountAmount: discountAmount,
      total: sub - discountAmount,
    };
  }, [validItems]);

  const handleRemove = async (itemId) => {
    const removedItem = items.find((i) => i._id === itemId);
    if (isAuthenticated) {
      cartAPI.remove(itemId).catch(() => {});
    }
    removeItem(itemId);
    toast.success('Removed from bag');
    if (removedItem) {
      trackEvent('remove_from_cart', {
        productId: removedItem.product?._id,
        productName: removedItem.product?.name,
        productCategory: removedItem.product?.category,
        quantity: removedItem.quantity,
      });
    }
  };

  const handleQuantityChange = async (item, newQty) => {
    if (newQty < 1) return;
    updateQuantity(item._id, newQty);
    if (isAuthenticated) {
      cartAPI.update(item._id, { quantity: newQty }).catch(() => {});
    }
  };

  const handleProceedToCheckout = () => {
    const productLabel =
      validItems.length === 1
        ? `${validItems[0].product?.name} – ${validItems[0].size}${
            validItems[0].tier && validItems[0].tier !== 'Standard' ? ` (${validItems[0].tier})` : ''
          }`
        : `${validItems.length} items`;

    const qs = new URLSearchParams({
      name: productLabel,
      price: String(Math.round(total)),
      qty: '1',
      fromCart: '1',
      ...(validItems.length === 1 && validItems[0].product?._id
        ? { productId: validItems[0].product._id }
        : {}),
    });
    navigate(`/quick-checkout?${qs.toString()}`);
  };

  return (
    <>
      <SEOHead
        title={`Shopping Bag (${items.length}) | VYBE Bangladesh`}
        description="Review your selected posters & frames at VYBE Bangladesh."
        canonicalPath="/cart"
        noIndex
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
              BAG MANIFEST · {totalItems} ITEMS
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Your Collection Bag
            </h1>
          </div>

          {validItems.length === 0 ? (
            <div className="p-12 sm:p-20 text-center">
              <LuShoppingBag className="w-12 h-12 text-ink-muted mx-auto mb-4" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold mb-2">Your bag is empty</h2>
              <p className="text-sm text-ink-secondary mb-6">
                Explore 300 GSM archival posters or upload your own print in Custom Studio.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button variant="primary" onClick={() => navigate('/products')}>
                  Browse Catalog
                </Button>
                <Button variant="secondary" onClick={() => navigate('/customize')}>
                  Custom Studio
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 divide-y divide-subtle border-b lg:border-b-0 lg:border-r border-subtle">
                {validItems.map((item) => {
                  const unitPrice = getItemPrice(item);
                  const rawImg =
                    item.customization?.uploadedImageUrl ||
                    item.product?.images?.[0]?.urls?.thumbnail ||
                    item.product?.images?.[0]?.url ||
                    '';
                  const thumb = optimizeCloudinaryUrl(rawImg, 'thumbnail');

                  return (
                    <div key={item._id} className="p-4 sm:p-6 flex gap-4 sm:gap-6 items-start">
                      <div className="w-20 sm:w-24 aspect-[3/4] border border-subtle bg-surface shrink-0 overflow-hidden">
                        <ProtectedImage
                          src={thumb}
                          alt={item.product?.name || 'Poster'}
                          className="w-full h-full object-cover"
                          showWatermark={false}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              to={`/products/${item.product?._id}`}
                              className="font-display text-base sm:text-lg font-bold text-ink hover:text-vermilion"
                            >
                              {item.product?.name}
                            </Link>
                            <p className="font-mono text-xs uppercase tracking-wider text-ink-muted mt-1">
                              {item.product?.productType === 'wobbler'
                                ? 'Solar Wobbler · Kinetic Series'
                                : `${item.size || 'Standard'} · ${item.tier || 'Standard'} · ${
                                    item.frame || 'No Frame'
                                  }`}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemove(item._id)}
                            aria-label={`Remove ${item.product?.name}`}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-ink-muted hover:text-status-danger cursor-pointer"
                          >
                            <LuTrash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-4 mt-4">
                          <div className="inline-flex items-center border border-grid bg-canvas">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-10 h-10 inline-flex items-center justify-center hover:bg-surface cursor-pointer"
                            >
                              <LuMinus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="w-10 h-10 inline-flex items-center justify-center hover:bg-surface cursor-pointer"
                            >
                              <LuPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-ink">
                            ৳{(unitPrice * item.quantity).toLocaleString('en-BD')}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-4 p-6 sm:p-8 bg-surface">
                <div className="sticky top-24 space-y-5">
                  <h2 className="font-display text-xl font-bold border-b border-subtle pb-3">
                    Order Summary
                  </h2>

                  <div className="space-y-2.5 font-mono text-sm tabular-nums">
                    <div className="flex justify-between text-ink-secondary">
                      <span>Subtotal</span>
                      <span>৳{subtotal.toLocaleString('en-BD')}</span>
                    </div>
                    {bundleDiscountPercent > 0 && (
                      <div className="flex justify-between text-status-success">
                        <span>Bundle Offer ({bundleDiscountPercent}%)</span>
                        <span>-৳{Math.round(bundleDiscountAmount).toLocaleString('en-BD')}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-ink-secondary text-xs">
                      <span>Delivery</span>
                      <span>Dhaka ৳100 · Outside ৳140</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-ink border-t border-grid pt-3">
                      <span>Total</span>
                      <span>৳{Math.round(total).toLocaleString('en-BD')}</span>
                    </div>
                  </div>

                  <Button variant="primary" size="lg" onClick={handleProceedToCheckout} className="w-full">
                    <span>Proceed to Checkout</span>
                    <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>

                  <Link
                    to="/products"
                    className="block text-center font-mono text-xs uppercase tracking-wider text-ink-secondary hover:text-ink underline"
                  >
                    Continue Browsing
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
