/**
 * Customer order helpers: merge legacy (Order) + Quick Checkout (PipelineOrder)
 * records into one display shape for /my-orders and /account.
 */
import { optimizeCloudinaryUrl } from './optimizeImage';

export const WHATSAPP_NUMBER = '8801410809138';
export const WHATSAPP_DISPLAY = '+880 1410-809138';

export const BD_DISTRICTS = [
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

export const BD_PHONE_RE = /^(?:\+?880|0)1[3-9]\d{8}$/;

export const STAGES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export const STAGE_LABEL = {
  pending: 'Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function whatsappLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function normalizeStatus(raw = '') {
  const s = String(raw).toLowerCase();
  if (['cancelled', 'rejected'].includes(s)) return 'cancelled';
  if (s === 'delivered') return 'delivered';
  if (s === 'shipped') return 'shipped';
  if (['processing', 'printing'].includes(s)) return 'processing';
  if (s === 'confirmed') return 'confirmed';
  return 'pending';
}

function img(raw) {
  if (!raw) return '';
  return raw.includes('cloudinary.com') ? optimizeCloudinaryUrl(raw, 'medium') : raw;
}

export function normalizeLegacyOrder(o) {
  const status = normalizeStatus(o.orderStatus);
  const items = (o.items || []).map((it) => {
    const cust = it.customization || {};
    const isCustom = Boolean(cust.uploadedImageUrl || cust.frameColor || cust.textOverlay);
    return {
      name: it.name || it.product?.name || 'Custom Print',
      productId: it.product?._id || '',
      size: it.size || '',
      tier: it.tier || '',
      frame: cust.frameColor || it.frame || '',
      quantity: it.quantity || 1,
      price: Number(it.price || 0),
      image: img(
        cust.uploadedImageUrl ||
          it.image ||
          it.product?.images?.[0]?.urls?.medium ||
          it.product?.images?.[0]?.url ||
          ''
      ),
      isCustom,
      textOverlay: cust.textOverlay || '',
      customStatus: cust.status || '',
      rejectionReason: cust.rejectionReason || '',
    };
  });

  return {
    key: `legacy-${o._id}`,
    source: 'legacy',
    rawId: o._id,
    number: o.orderNumber || String(o._id).slice(-8).toUpperCase(),
    createdAt: o.createdAt,
    status,
    total: Number(o.pricing?.total || 0),
    subtotal: Number(o.pricing?.subtotal || 0),
    delivery: Number(o.pricing?.shippingCost || 0),
    paymentMethod: o.paymentMethod === 'cod' ? 'Cash On Delivery' : (o.paymentMethod || ''),
    address: [o.shippingAddress?.street, o.shippingAddress?.city].filter(Boolean).join(', '),
    courier: o.shippingProvider || '',
    tracking: o.trackingNumber || '',
    items,
    hasCustom: items.some((i) => i.isCustom),
    canCancel: ['pending', 'pending_admin_review'].includes(o.orderStatus),
    timeline: (o.statusHistory || []).map((h) => ({
      status: h.status,
      at: h.timestamp || h.changedAt,
      note: h.note || '',
    })),
  };
}

export function normalizePipelineOrder(o) {
  const status = normalizeStatus(o.status);
  const items = (o.products || []).map((p) => ({
    name: p.name || 'Item',
    productId: p.isCustom ? '' : p.productId || '',
    size: p.size || '',
    tier: p.tier || '',
    frame: p.frameColor || p.frame || '',
    quantity: p.quantity || 1,
    price: Number(p.price || 0),
    image: img(p.uploadedImageUrl || p.image_url || ''),
    isCustom: Boolean(p.isCustom),
    textOverlay: p.textOverlay || '',
    customStatus: p.isCustom ? p.customStatus || 'pending' : '',
    rejectionReason: p.rejectionReason || '',
  }));

  return {
    key: `pipe-${o._id}`,
    source: 'pipeline',
    rawId: o._id,
    number: o.orderId,
    createdAt: o.createdAt,
    status,
    total: Number(o.total || 0),
    subtotal: Number(o.subtotal || 0),
    delivery: Number(o.deliveryCharge || 0),
    paymentMethod: o.paymentMethod || '',
    address: [o.address, o.district].filter(Boolean).join(', '),
    courier: o.courier || '',
    tracking: o.trackingId || '',
    items,
    hasCustom: Boolean(o.isCustomOrder) || items.some((i) => i.isCustom),
    canCancel: false,
    timeline: (o.statusTimeline || []).map((t) => ({
      status: t.status,
      at: t.changedAt,
      note: t.note || '',
    })),
  };
}

/** Fetch + merge both order sources. Never throws if only one fails. */
export async function loadCustomerOrders(ordersAPI) {
  const [legacy, pipeline] = await Promise.allSettled([
    ordersAPI.getMyOrders(),
    ordersAPI.getMyPipelineOrders(),
  ]);

  const legacyRows = legacy.status === 'fulfilled' ? legacy.value?.data || [] : [];
  const pipeRows = pipeline.status === 'fulfilled' ? pipeline.value?.data || [] : [];

  if (legacy.status === 'rejected' && pipeline.status === 'rejected') {
    throw new Error('Failed to load orders');
  }

  return [
    ...legacyRows.map(normalizeLegacyOrder),
    ...pipeRows.map(normalizePipelineOrder),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function orderStats(orders) {
  const live = orders.filter((o) => o.status !== 'cancelled');
  return {
    total: orders.length,
    active: orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    spend: live.reduce((sum, o) => sum + o.total, 0),
  };
}

export const STATUS_BADGE = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'info',
  shipped: 'info',
  delivered: 'success',
  cancelled: 'danger',
};
