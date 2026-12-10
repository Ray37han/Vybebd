import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { FiTrash2, FiShoppingBag, FiTag } from 'react-icons/fi';
import { useCartStore, useAuthStore } from '../store';
import { cartAPI } from '../api';
import { useAnalytics } from '../context/AnalyticsContext';
import { ScrollReveal, StaggerContainer, StaggerItem } from '../components/PageTransition';
import toast from 'react-hot-toast';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';

export default function Cart() {
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, getTotal } = useCartStore();
  const { isAuthenticated } = useAuthStore();
  const { trackEvent } = useAnalytics();
  const [darkMode, setDarkMode] = useState(false); // Default to light theme

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    setDarkMode(savedTheme ? savedTheme === 'dark' : false); // Default to light

    const handleThemeChange = () => {
      const currentTheme = localStorage.getItem('theme');
      setDarkMode(currentTheme === 'dark');
    };

    window.addEventListener('storage', handleThemeChange);
    window.addEventListener('themeChange', handleThemeChange);

    return () => {
      window.removeEventListener('storage', handleThemeChange);
      window.removeEventListener('themeChange', handleThemeChange);
    };
  }, []);

  const handleRemove = async (itemId) => {
    try {
      const removedItem = items.find(i => i._id === itemId);
      if (isAuthenticated) {
        await cartAPI.remove(itemId);
      }
      removeItem(itemId);
      toast.success('Removed from cart');
      if (removedItem) {
        trackEvent('remove_from_cart', {
          productId: removedItem.product?._id,
          productName: removedItem.product?.name,
          productCategory: removedItem.product?.category,
          quantity: removedItem.quantity,
        });
      }
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const handleQuantityChange = async (item, newQuantity) => {
    if (newQuantity < 1) return;
    
    // Update local state immediately for better UX
    updateQuantity(item._id, newQuantity);
    
    // Try to sync with backend if authenticated
    if (isAuthenticated) {
      try {
        await cartAPI.update(item._id, { quantity: newQuantity });
      } catch (error) {
        console.error('Failed to sync quantity with server:', error);
        // Silent fail - local state is already updated
      }
    }
  };

  if (items.length === 0) {
    return (
      <>
      <Helmet>
        <title>Shopping Cart | VYBE - Premium Posters Bangladesh</title>
        <meta name="description" content="Your VYBE shopping cart. Review your premium poster selections and proceed to checkout." />
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <div className={`pt-24 pb-12 min-h-screen flex items-center justify-center ${
        darkMode
          ? 'bg-gradient-to-b from-moon-night via-moon-midnight to-moon-night'
          : 'bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50'
      }`}>
        <div className="text-center">
          <FiShoppingBag className={`w-24 h-24 mx-auto mb-4 ${
            darkMode ? 'text-moon-gold/40' : 'text-purple-300'
          }`} />
          <h2 className={`text-3xl font-bold mb-4 ${
            darkMode ? 'text-moon-silver' : 'text-gray-900'
          }`}>Your cart is empty</h2>
          <p className={`mb-8 ${
            darkMode ? 'text-moon-silver/60' : 'text-gray-600'
          }`}>Start shopping to add items to your cart</p>
          <Link 
            to="/products" 
            className={`inline-block px-8 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 ${
              darkMode
                ? 'bg-gradient-to-r from-moon-mystical to-moon-gold text-white hover:shadow-moon-gold/50'
                : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-purple-500/50'
            }`}
          >
            Browse Products
          </Link>
        </div>
      </div>
      </>
    );
  }

  // Allow wobbler items (no sizes[]) and all items with a basePrice fallback.
  // Previously this silently dropped wobbler items from the cart view.
  const validItems = items.filter(
    (item) => item?.product && (
      (item.product.sizes && Array.isArray(item.product.sizes)) ||
      item.product.basePrice != null
    )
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
    // Wobbler / single-SKU: no sizes variant, use basePrice directly
    const hasSizes = item.product?.sizes?.length > 0;
    if (!hasSizes) return item.product?.basePrice || 0;
    const variant = getVariantForCartItem(item);
    return variant?.price || item.product?.basePrice || 0;
  };

  const getItemOriginalPrice = (item) => {
    const hasSizes = item.product?.sizes?.length > 0;
    const price = getItemPrice(item);
    if (!hasSizes) return item.product?.originalPrice || Math.round(price / 0.75);
    const variant = getVariantForCartItem(item);
    return variant?.originalPrice || item.product?.originalPrice || Math.round(price / 0.75);
  };

  const { subtotal, totalItems, bundleDiscountPercent, bundleDiscountAmount, originalPrice, baseSavings, totalSavings, total } = useMemo(() => {
    const sub = validItems.reduce((sum, item) => sum + getItemPrice(item) * (item.quantity || 1), 0);
    const count = validItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
    
    let discountPercent = 0;
    if (count >= 10) discountPercent = 15;
    else if (count >= 5) discountPercent = 10;
    else if (count >= 2) discountPercent = 5;

    const discountAmount = (sub * discountPercent) / 100;
    
    const origPrice = validItems.reduce(
      (sum, item) => sum + getItemOriginalPrice(item) * (item.quantity || 1),
      0
    );
    
    const bSavings = origPrice - sub;
    const tSavings = bSavings + discountAmount;
    const finalTotal = sub - discountAmount;

    return {
      subtotal: sub,
      totalItems: count,
      bundleDiscountPercent: discountPercent,
      bundleDiscountAmount: discountAmount,
      originalPrice: origPrice,
      baseSavings: bSavings,
      totalSavings: tSavings,
      total: finalTotal,
    };
  }, [validItems]);

  return (
    <>
    <Helmet>
      <title>{`Shopping Cart (${items.length} items) | VYBE Bangladesh`}</title>
      <meta name="description" content="Your VYBE shopping cart. Review your premium poster selections and proceed to checkout." />
      <meta name="robots" content="noindex, follow" />
    </Helmet>
    <div className={`pt-24 pb-12 min-h-screen ${
      darkMode
        ? 'bg-gradient-to-b from-moon-night via-moon-midnight to-moon-night'
        : 'bg-gradient-to-b from-blue-50 via-purple-50 to-pink-50'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full min-w-0">
        <h1 className={`text-3xl sm:text-4xl font-bold mb-6 sm:mb-8 ${
          darkMode
            ? 'moon-gradient-text animate-glow'
            : 'bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent'
        }`}>Shopping Cart</h1>

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 w-full min-w-0">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4 min-w-0">
            {validItems.map((item) => {
              const sizePrice = getItemPrice(item);
              const strikePrice = getItemOriginalPrice(item);
              return (
                <div 
                  key={item._id} 
                  className={`p-3.5 sm:p-4 rounded-2xl border transition-all duration-300 hover:shadow-lg ${
                    darkMode
                      ? 'bg-moon-midnight/50 border-moon-gold/20 hover:border-moon-gold/40'
                      : 'bg-white border-purple-200 hover:border-purple-300'
                  }`}
                >
                  <div className="flex gap-3 sm:gap-4">
                    <img
                      src={optimizeCloudinaryUrl(item.product?.images?.[0]?.urls?.thumbnail || item.product?.images?.[0]?.url, 200)}
                      alt={item.product?.name || 'Product'}
                      loading="lazy"
                      decoding="async"
                      className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className={`font-semibold text-base sm:text-lg truncate ${
                            darkMode ? 'text-moon-silver' : 'text-gray-900'
                          }`} title={item.product?.name}>
                            {item.product?.name}
                          </h3>
                          {/* Smart label: wobbler shows product type, poster shows size/tier/frame */}
                          <p className={`text-xs sm:text-sm mt-0.5 line-clamp-2 ${
                            darkMode ? 'text-moon-silver/60' : 'text-gray-600'
                          }`}>
                            {item.product?.productType === 'wobbler'
                              ? 'Solar Wobbler · Solar Powered'
                              : `Option: ${item.tier || 'Standard'} • Size: ${item.size}${item.frame && item.frame !== 'No Frame' ? ` • Frame: ${item.frame}` : ''}`
                            }
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemove(item._id)}
                          className={`shrink-0 p-1.5 sm:p-2 rounded-lg transition-colors -mr-1 -mt-1 ${
                            darkMode
                              ? 'text-red-400 hover:text-red-300 hover:bg-red-500/10'
                              : 'text-red-500 hover:text-red-700 hover:bg-red-50'
                          }`}
                          aria-label="Remove item"
                        >
                          <FiTrash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>

                      {item.customization && (
                        <div className={`text-xs my-1.5 space-y-0.5 ${
                          darkMode ? 'text-moon-gold/80' : 'text-purple-600'
                        }`}>
                          <p>✨ Customized Product</p>
                          {item.customization.uploadedImageUrl && (
                            <p>📸 Custom Image Uploaded</p>
                          )}
                          {item.customization.textOverlay && (
                            <p className="truncate">✍️ Text: {item.customization.textOverlay}</p>
                          )}
                          {item.customization.frameColor && (
                            <p>🖼️ Frame: {item.customization.frameColor}</p>
                          )}
                        </div>
                      )}

                      <div className="mt-3 pt-2.5 border-t border-dashed flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 border-gray-200/50 dark:border-white/10">
                        <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
                          <p className={`text-base sm:text-lg font-bold ${
                            darkMode ? 'text-moon-gold' : 'text-purple-600'
                          }`}>৳{sizePrice}</p>
                          <span className={`text-xs line-through ${
                            darkMode ? 'text-moon-silver/40' : 'text-gray-400'
                          }`}>
                            ৳{strikePrice}
                          </span>
                          <span className={`text-[10px] sm:text-xs font-bold px-1.5 py-0.5 rounded ${
                            darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                          }`}>
                            25% OFF
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                          <button
                            onClick={() => handleQuantityChange(item, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label={`Decrease quantity for ${item.product?.name || 'item'}`}
                            className={`w-11 h-11 sm:w-9 sm:h-9 rounded-lg border font-bold text-sm sm:text-base transition-all flex items-center justify-center ${
                              item.quantity <= 1
                                ? darkMode
                                  ? 'border-moon-silver/20 text-moon-silver/30 cursor-not-allowed'
                                  : 'border-gray-200 text-gray-300 cursor-not-allowed'
                                : darkMode
                                  ? 'border-moon-gold/30 hover:bg-moon-gold hover:text-moon-night text-moon-gold active:scale-95'
                                  : 'border-purple-300 hover:bg-purple-600 hover:text-white text-purple-600 active:scale-95'
                            }`}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            aria-label={`Quantity for ${item.product?.name || 'item'}`}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 1;
                              handleQuantityChange(item, Math.max(1, val));
                            }}
                            className={`w-10 sm:w-12 h-11 sm:h-9 text-center text-xs sm:text-sm font-semibold border rounded-lg focus:outline-none transition-all ${
                              darkMode
                                ? 'bg-moon-night/50 border-moon-gold/30 text-moon-silver focus:border-moon-gold'
                                : 'bg-white border-purple-200 text-gray-900 focus:border-purple-600'
                            }`}
                          />
                          <button
                            onClick={() => handleQuantityChange(item, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.product?.name || 'item'}`}
                            className={`w-11 h-11 sm:w-9 sm:h-9 rounded-lg border font-bold text-sm sm:text-base transition-all flex items-center justify-center ${
                              darkMode
                                ? 'border-moon-gold/30 hover:bg-moon-gold hover:text-moon-night text-moon-gold'
                                : 'border-purple-300 hover:bg-purple-600 hover:text-white text-purple-600'
                            } active:scale-95`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="lg:col-span-1 min-w-0">
            <div className={`p-5 sm:p-6 sticky top-24 rounded-2xl border shadow-lg ${
              darkMode
                ? 'bg-moon-midnight/50 border-moon-gold/20'
                : 'bg-white border-purple-200'
            }`}>
              <h2 className={`text-xl font-bold mb-4 ${
                darkMode ? 'text-moon-silver' : 'text-gray-900'
              }`}>Order Summary</h2>
              
              {/* Discount Banner */}
              <div className={`mb-4 p-3 rounded-lg flex items-center justify-between ${
                darkMode ? 'bg-green-500/20 border border-green-500/30' : 'bg-green-50 border border-green-200'
              }`}>
                <div>
                  <p className={`text-sm font-bold ${darkMode ? 'text-green-400' : 'text-green-700'}`}>
                    <span className="inline-flex items-center gap-1">
                      <FiTag className="w-3.5 h-3.5" /> You're saving ৳{totalSavings.toFixed(2)}
                    </span>
                  </p>
                  <p className={`text-xs mt-1 ${darkMode ? 'text-green-300/70' : 'text-green-600'}`}>
                    Base discount {bundleDiscountPercent > 0 && `+ ${bundleDiscountPercent}% Bundle Offer!`}
                  </p>
                </div>
              </div>
              
              <div className="space-y-3 mb-4">
                <div className={`flex justify-between ${
                  darkMode ? 'text-moon-silver/80' : 'text-gray-700'
                }`}>
                  <span>Subtotal</span>
                  <span>৳{subtotal.toFixed(2)}</span>
                </div>
                
                {bundleDiscountPercent > 0 && (
                  <div className="flex justify-between text-green-600 dark:text-green-400 font-medium">
                    <span>Bundle Discount ({bundleDiscountPercent}%)</span>
                    <span>-৳{bundleDiscountAmount.toFixed(2)}</span>
                  </div>
                )}
                
                <div className={`flex justify-between items-center gap-2 ${
                  darkMode ? 'text-moon-silver/80' : 'text-gray-700'
                }`}>
                  <span className="shrink-0">Shipping</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-300 text-right">
                    Dhaka ৳100 • Outside ৳140
                  </span>
                </div>
                <div className={`border-t pt-3 flex justify-between text-lg font-bold ${
                  darkMode
                    ? 'border-moon-gold/20 text-moon-silver'
                    : 'border-purple-100 text-gray-900'
                }`}>
                  <span>Total</span>
                  <span className={darkMode ? 'text-moon-gold' : 'text-purple-600'}>৳{total.toFixed(2)}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  const productLabel = validItems.length === 1
                    ? `${validItems[0].product?.name} – ${validItems[0].size}${validItems[0].tier && validItems[0].tier !== 'Standard' ? ` (${validItems[0].tier})` : ''}`
                    : `${validItems.length} items`;
                  const qs = new URLSearchParams({
                    name:  productLabel,
                    price: String(Math.round(total)),
                    qty:   '1',
                    fromCart: '1',
                    ...(validItems.length === 1 && validItems[0].product?._id
                      ? { productId: validItems[0].product._id }
                      : {}),
                  });
                  navigate(`/quick-checkout?${qs.toString()}`);
                }}
                className={`w-full px-6 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 ${
                  darkMode
                    ? 'bg-gradient-to-r from-moon-mystical to-moon-gold text-white hover:shadow-moon-gold/50'
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-purple-500/50'
                }`}
              >
                Proceed to Checkout
              </button>
              <Link
                to="/products"
                className={`block text-center mt-4 hover:underline transition-colors ${
                  darkMode ? 'text-moon-gold hover:text-moon-gold/80' : 'text-purple-600 hover:text-purple-700'
                }`}
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
