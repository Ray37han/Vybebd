/**
 * QuickCheckout – Vybe Order Pipeline Checkout
 * Preserves POST /api/pipeline/create, deliveryCharge (Dhaka 100 / Outside 140),
 * Meta Pixel InitiateCheckout, and attribution telemetry.
 */
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LuLock, LuTruck, LuSmartphone, LuBanknote, LuArrowRight } from 'react-icons/lu';
import { useAuthStore, useCartStore } from '../store';
import { trackInitiateCheckout, getMetaBrowserContext } from '../utils/metaPixel';
import { getAttribution } from '../utils/attribution';
import {
  getCartItemUnitPrice,
  calculateCartTotals,
  getBundleDiscountPercent,
} from '../utils/pricing';
import { API_BASE_URL } from '../config/api';
import SEOHead from '../components/SEOHead';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';

const BD_DISTRICTS = [
  'Bagerhat','Bandarban','Barguna','Barisal','Bhola','Bogura','Brahmanbaria',
  'Chandpur','Chapainawabganj','Chattogram','Chuadanga','Cumilla',"Cox's Bazar",
  'Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj',
  'Habiganj','Jamalpur','Jashore','Jhalokati','Jhenaidah','Joypurhat',
  'Khagrachari','Khulna','Kishoreganj','Kurigram','Kushtia','Lakshmipur',
  'Lalmonirhat','Madaripur','Magura','Manikganj','Meherpur','Moulvibazar',
  'Munshiganj','Mymensingh','Naogaon','Narail','Narayanganj','Narsingdi',
  'Natore','Netrokona','Nilphamari','Noakhali','Pabna','Panchagarh',
  'Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur',
  'Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet',
  'Tangail','Thakurgaon',
];

const PAYMENT_METHODS = [
  { id: 'Cash On Delivery', label: 'Cash On Delivery', icon: LuBanknote, hint: 'Pay upon delivery' },
  { id: 'bKash', label: 'bKash', icon: LuSmartphone, hint: 'Send Money + TrxID' },
  { id: 'Nagad', label: 'Nagad', icon: LuSmartphone, hint: 'Send Money + TrxID' },
];

const BD_PHONE_RE = /^01[3-9]\d{8}$/;

const API_BASE = API_BASE_URL;

export default function QuickCheckout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { clearCart, items: cartItems } = useCartStore();
  const { isAuthenticated, token } = useAuthStore();

  const urlProductId = params.get('productId') || '';
  const urlProductName = params.get('name') || '';
  const urlProductImage = params.get('image') || '';
  const urlPrice = parseFloat(params.get('price') || '0');
  const urlQty = parseInt(params.get('qty') || '1', 10);
  const urlSize = params.get('size') || '';
  const urlTier = params.get('tier') || 'Standard';
  const urlFrame = params.get('frame') || '';
  const urlIsCustom = params.get('isCustom') === '1';
  const urlPublicId = params.get('publicId') || '';
  const urlTextOverlay = params.get('textOverlay') || '';
  const urlInstructions = params.get('instructions') || '';
  const fromCart = params.get('fromCart') === '1' || params.get('fromCart') === 'true';

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    district: '',
    address: '',
    orderNotes: '',
    productName: urlProductName,
    productId: urlProductId,
    productImageUrl: urlProductImage,
    price: urlPrice || '',
    quantity: urlQty || 1,
    paymentMethod: 'Cash On Delivery',
    transactionId: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const usingLiveCart = fromCart && Array.isArray(cartItems) && cartItems.length > 0;
  const cartSummary = usingLiveCart ? calculateCartTotals(cartItems) : null;

  const qty = parseInt(form.quantity, 10) || 1;
  const baseSubtotal = usingLiveCart
    ? cartSummary.subtotal
    : (parseFloat(form.price) || 0) * qty;

  const bundleDiscountPercent = usingLiveCart
    ? cartSummary.bundleDiscountPercent
    : getBundleDiscountPercent(qty);

  const discountAmount = usingLiveCart
    ? cartSummary.bundleDiscountAmount
    : Math.round((baseSubtotal * bundleDiscountPercent) / 100);
  const discountedSubtotal = usingLiveCart
    ? cartSummary.total
    : Math.max(0, baseSubtotal - discountAmount);

  useEffect(() => {
    if (usingLiveCart && cartSummary) {
      const nextPrice = String(Math.round(cartSummary.total));
      setForm((prev) => (prev.price === nextPrice ? prev : { ...prev, price: nextPrice }));
    }
  }, [usingLiveCart, cartSummary?.total]);

  let shippingCost = 0;
  if (form.district) {
    shippingCost = form.district === 'Dhaka' ? 100 : 140;
  }

  const total = discountedSubtotal + shippingCost;

  useEffect(() => {
    if (fromCart && cartItems?.length > 0) {
      trackInitiateCheckout(cartItems, total);
    } else if (!fromCart && form.price) {
      trackInitiateCheckout(
        [{ product: { _id: form.productId, name: form.productName, price: parseFloat(form.price) || 0 }, quantity: qty }],
        total
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  function validate() {
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'Full name is required';
    if (!BD_PHONE_RE.test(form.phone.trim())) errs.phone = 'Enter a valid BD number: 01XXXXXXXXX';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email';
    if (!form.district) errs.district = 'Please select your district';
    if (!form.address.trim()) errs.address = 'Delivery address is required';
    if (!form.productName.trim()) errs.productName = 'Product name is required';
    if (!form.price || parseFloat(form.price) <= 0) errs.price = 'Price must be greater than 0';
    if (!form.quantity || parseInt(form.quantity, 10) < 1) errs.quantity = 'Quantity must be at least 1';
    if ((form.paymentMethod === 'bKash' || form.paymentMethod === 'Nagad') && !form.transactionId.trim()) {
      errs.transactionId = `Transaction ID is required for ${form.paymentMethod}`;
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const firstErr = document.querySelector('[aria-invalid="true"]');
      if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setLoading(true);
    setApiError('');

    try {
      const orderProducts =
        usingLiveCart
          ? cartSummary.validItems.map((item) => {
              const price = getCartItemUnitPrice(item);
              const customUrl = item.customization?.uploadedImageUrl || '';
              const isCustomItem = Boolean(
                item.customization ||
                item.product?.category === 'custom' ||
                String(item.product?._id || '').startsWith('custom_')
              );
              const imgUrl =
                customUrl ||
                item.product?.images?.[0]?.urls?.thumbnail ||
                item.product?.images?.[0]?.url ||
                '';

              return {
                name: item.product?.name || form.productName.trim(),
                productId: item.product?._id || '',
                productType: isCustomItem ? 'custom' : (item.product?.productType || 'poster'),
                quantity: parseInt(item.quantity, 10),
                price: parseFloat(price),
                image_url: imgUrl,
                size: item.size || '',
                tier: item.tier || 'Standard',
                frame: item.frame || '',
                frameColor: item.customization?.frameColor || item.frame || '',
                isCustom: isCustomItem,
                uploadedImageUrl: customUrl,
                uploadedImagePublicId: item.customization?.uploadedImagePublicId || '',
                textOverlay: item.customization?.textOverlay || '',
                adminInstructions: item.customization?.adminInstructions || '',
              };
            })
          : [
              {
                name: form.productName.trim(),
                productId: form.productId?.trim() || '',
                productType: urlIsCustom ? 'custom' : '',
                quantity: parseInt(form.quantity, 10),
                price: parseFloat(form.price),
                image_url: form.productImageUrl?.trim() || '',
                size: urlSize,
                tier: urlTier,
                frame: urlFrame,
                frameColor: urlFrame,
                isCustom: urlIsCustom,
                uploadedImageUrl: urlIsCustom ? (form.productImageUrl?.trim() || '') : '',
                uploadedImagePublicId: urlPublicId,
                textOverlay: urlTextOverlay,
                adminInstructions: urlInstructions,
              },
            ];

      const payload = {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        district: form.district,
        address: form.address.trim(),
        orderNotes: form.orderNotes.trim(),
        productName: form.productName.trim(),
        productId: form.productId.trim(),
        productImageUrl: form.productImageUrl?.trim() || '',
        price: parseFloat(form.price),
        quantity: parseInt(form.quantity, 10),
        deliveryCharge: shippingCost,
        isCustomOrder: urlIsCustom || orderProducts.some((p) => p.isCustom),
        products: orderProducts,
        paymentMethod: form.paymentMethod,
        transactionId: form.transactionId.trim(),
        pageUrl: window.location.href,
      };

      const browser = getMetaBrowserContext();
      const attribution = getAttribution();

      const res = await fetch(`${API_BASE}/pipeline/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, browser, attribution }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const msg = data.errors?.[0]?.msg || data.message || 'Something went wrong. Please try again.';
        setApiError(msg);
        return;
      }

      if (fromCart) {
        clearCart();
        if (isAuthenticated && token) {
          fetch(`${API_BASE}/cart`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }).catch(() => {});
        }
      }

      navigate('/order-confirmed', {
        state: {
          orderId: data.orderId,
          customerName: form.customerName,
          email: form.email.trim(),
          productId: form.productId,
          productName: form.productName,
          products: payload.products,
          quantity: parseInt(form.quantity, 10),
          deliveryCharge: shippingCost,
          total,
          paymentMethod: form.paymentMethod,
        },
        replace: true,
      });
    } catch {
      setApiError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SEOHead
        title="Checkout — Express Order | VYBE Bangladesh"
        description="Complete your VYBE Bangladesh order. Cash on Delivery, bKash, or Nagad across all 64 districts."
        canonicalPath="/quick-checkout"
        noIndex
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface relative">
            <RegistrationCrosshair position="top-left" accent />
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1 flex items-center gap-1.5">
              <LuLock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>EXPRESS ORDER PIPELINE · NO LOGIN REQUIRED</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Complete Your Order
            </h1>
          </div>

          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 7 Cols: Customer, Address, Payment */}
            <div className="lg:col-span-7 p-6 sm:p-10 space-y-8 border-b lg:border-b-0 lg:border-r border-subtle">
              {/* Section 1: Customer */}
              <div className="space-y-4">
                <h2 className="font-mono text-xs uppercase tracking-widest text-ink font-semibold border-b border-subtle pb-2">
                  01 · Contact Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    name="customerName"
                    required
                    value={form.customerName}
                    onChange={handleChange}
                    error={errors.customerName}
                    placeholder="Rakibul Hasan"
                    autoComplete="name"
                  />
                  <Input
                    label="Phone Number"
                    name="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    error={errors.phone}
                    placeholder="01XXXXXXXXX"
                    inputMode="numeric"
                    maxLength={11}
                    hint={
                      form.phone && !BD_PHONE_RE.test(form.phone)
                        ? 'Format: 11 digits starting with 01'
                        : undefined
                    }
                  />
                </div>

                <Input
                  label="Email (Optional)"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  error={errors.email}
                  placeholder="you@example.com"
                  hint="Get instant order confirmation receipt & courier tracking updates"
                  autoComplete="email"
                />
              </div>

              {/* Section 2: Delivery */}
              <div className="space-y-4">
                <h2 className="font-mono text-xs uppercase tracking-widest text-ink font-semibold border-b border-subtle pb-2">
                  02 · Bangladesh Delivery Address
                </h2>

                <Select
                  label="District (64 Districts)"
                  name="district"
                  required
                  value={form.district}
                  onChange={handleChange}
                  error={errors.district}
                >
                  <option value="">— Select your district —</option>
                  {BD_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d} — {d === 'Dhaka' ? '৳100' : '৳140'}
                    </option>
                  ))}
                </Select>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="checkout-address"
                    className="text-xs font-mono uppercase tracking-wider text-ink-secondary flex items-center gap-1"
                  >
                    <span>Full Street Address</span>
                    <span className="text-vermilion">*</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    name="address"
                    rows={3}
                    value={form.address}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.address) || undefined}
                    placeholder="House, Road, Block/Sector, Area, Upazila..."
                    className={`w-full p-3.5 text-sm bg-canvas text-ink border rounded-control resize-none ${
                      errors.address ? 'border-status-danger' : 'border-subtle focus:border-ink'
                    }`}
                  />
                  {errors.address && (
                    <p role="alert" className="text-xs text-status-danger font-medium">
                      {errors.address}
                    </p>
                  )}
                </div>
              </div>

              {/* Section 3: Payment */}
              <div className="space-y-4">
                <h2 className="font-mono text-xs uppercase tracking-widest text-ink font-semibold border-b border-subtle pb-2">
                  03 · Payment Method
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PAYMENT_METHODS.map(({ id, label, icon: Icon, hint }) => {
                    const selected = form.paymentMethod === id;
                    return (
                      <label
                        key={id}
                        className={`p-3.5 border rounded-control cursor-pointer transition-colors flex flex-col gap-1 ${
                          selected
                            ? 'bg-ink text-canvas border-ink'
                            : 'bg-surface text-ink border-subtle hover:border-grid'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={id}
                          checked={selected}
                          onChange={handleChange}
                          className="sr-only"
                        />
                        <div className="flex items-center gap-2 font-display text-sm font-bold">
                          <Icon className={`w-4 h-4 ${selected ? 'text-vermilion' : ''}`} aria-hidden="true" />
                          <span>{label}</span>
                        </div>
                        <span className={`font-mono text-[10px] ${selected ? 'text-canvas/75' : 'text-ink-muted'}`}>
                          {hint}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {(form.paymentMethod === 'bKash' || form.paymentMethod === 'Nagad') && (
                  <div className="p-4 border border-grid bg-surface space-y-3">
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      Send Money to{' '}
                      <span className="font-mono font-bold text-ink bg-canvas border border-grid px-2 py-0.5">
                        01410809138
                      </span>{' '}
                      via {form.paymentMethod}, then enter your Transaction ID below for verification.
                    </p>
                    <Input
                      label={`${form.paymentMethod} Transaction ID`}
                      name="transactionId"
                      required
                      value={form.transactionId}
                      onChange={handleChange}
                      error={errors.transactionId}
                      placeholder="e.g. 8G5X9K2M"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs font-mono uppercase tracking-wider text-ink-secondary mb-1.5"
                  >
                    Order Notes (Optional)
                  </label>
                  <textarea
                    id="checkout-notes"
                    name="orderNotes"
                    rows={2}
                    value={form.orderNotes}
                    onChange={handleChange}
                    placeholder="Delivery window preference or frame note..."
                    className="w-full p-3 text-sm bg-canvas border border-subtle rounded-control resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Sticky Order Summary */}
            <div className="lg:col-span-5 p-6 sm:p-10 bg-surface">
              <div className="sticky top-24 space-y-6">
                <h2 className="font-mono text-xs uppercase tracking-widest text-ink font-semibold border-b border-grid pb-3">
                  Order Manifest
                </h2>

                <div className="space-y-3">
                  <Input
                    label="Order Item(s)"
                    name="productName"
                    required
                    value={form.productName}
                    onChange={urlProductName ? undefined : handleChange}
                    readOnly={!!urlProductName}
                    error={errors.productName}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Qty"
                      name="quantity"
                      type="number"
                      min={1}
                      max={99}
                      required
                      value={form.quantity}
                      onChange={fromCart ? undefined : handleChange}
                      readOnly={fromCart}
                      error={errors.quantity}
                    />
                    <Input
                      label="Price (৳)"
                      name="price"
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={form.price}
                      onChange={urlPrice ? undefined : handleChange}
                      readOnly={!!urlPrice}
                      error={errors.price}
                    />
                  </div>
                </div>

                <div className="border-y border-grid py-4 space-y-2.5 font-mono text-sm tabular-nums">
                  <div className="flex justify-between text-ink-secondary">
                    <span>Subtotal</span>
                    <span>৳{discountedSubtotal.toFixed(0)}</span>
                  </div>
                  {bundleDiscountPercent > 0 && (
                    <div className="flex justify-between text-status-success">
                      <span>Bundle ({bundleDiscountPercent}% off)</span>
                      <span>-৳{discountAmount.toFixed(0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-ink-secondary">
                    <span className="flex items-center gap-1.5">
                      <LuTruck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delivery</span>
                    </span>
                    <span>
                      {form.district ? `৳${shippingCost}` : 'Dhaka ৳100 / Outside ৳140'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xl font-bold text-ink border-t border-subtle pt-3">
                    <span>Total Payable</span>
                    <span>৳{total.toFixed(0)}</span>
                  </div>
                </div>

                {apiError && (
                  <div
                    role="alert"
                    className="p-3.5 border border-status-danger bg-status-danger/10 text-status-danger text-sm font-medium"
                  >
                    {apiError}
                  </div>
                )}

                <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                  <span>Place Order · ৳{total.toFixed(0)}</span>
                  <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>

                <p className="text-center font-mono text-[11px] text-ink-muted">
                  Confirmation call from VYBE dispatch within 24h.
                </p>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
