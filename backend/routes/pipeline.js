/**
 * Pipeline Order Routes
 * Base: /api/pipeline
 *
 * Public:
 *   POST /api/pipeline/create       – Submit a new quick-checkout order
 *
 * Admin (requires JWT + admin role):
 *   GET  /api/pipeline/orders       – List all pipeline orders
 *   GET  /api/pipeline/orders/:id   – Get single pipeline order
 *   PATCH /api/pipeline/orders/:id/status   – Update order status
 *   POST  /api/pipeline/orders/:id/courier  – Assign courier & dispatch
 *
 * Anti-spam: 5 orders per IP per hour (enforced in this file, not via
 * express-rate-limit middleware so we can use MongoDB-level counts).
 */

import express from 'express';
import rateLimit from 'express-rate-limit';
import { body, validationResult } from 'express-validator';

import PipelineOrder, { nextDailySeq } from '../models/PipelineOrder.js';
import { protect, authorize } from '../middleware/auth.js';
import { appendOrderToSheet, updateOrderInSheet } from '../services/googleSheets.js';
import { sendOrderNotification, sendStatusNotification } from '../services/whatsapp.js';
import { sendTelegramOrderNotification } from '../utils/telegramNotifier.js';
import { sendPipelineOrderConfirmation, sendPipelineStatusUpdate } from '../utils/emailService.js';
import courierAdapter, { SUPPORTED_COURIERS } from '../services/courier/index.js';
import { sendCapiPurchase } from '../services/metaCapi.js';

const router = express.Router();

const DELIVERY_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

function buildProductsFromPayload(body = {}) {
  if (Array.isArray(body.products) && body.products.length > 0) {
    return body.products
      .map((item) => {
        const uploadedUrl = String(item?.uploadedImageUrl || '').trim();
        const isCustom = Boolean(
          item?.isCustom ||
          item?.productType === 'custom' ||
          uploadedUrl ||
          String(item?.name || '').toLowerCase().includes('custom')
        );
        return {
          name:                  String(item?.name || '').trim(),
          productId:             String(item?.productId || '').trim(),
          productType:           String(item?.productType || (isCustom ? 'custom' : '')).trim(),
          quantity:              Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
          price:                 Number(item?.price) >= 0 ? Number(item.price) : 0,
          image_url:             String(item?.image_url || uploadedUrl || '').trim(),
          size:                  String(item?.size || '').trim(),
          tier:                  String(item?.tier || '').trim(),
          frame:                 String(item?.frame || '').trim(),
          frameColor:            String(item?.frameColor || item?.frame || '').trim(),
          isCustom,
          uploadedImageUrl:      uploadedUrl || (isCustom ? String(item?.image_url || '').trim() : ''),
          uploadedImagePublicId: String(item?.uploadedImagePublicId || '').trim(),
          textOverlay:           String(item?.textOverlay || '').trim(),
          adminInstructions:     String(item?.adminInstructions || '').trim(),
          customStatus:          'pending',
        };
      })
      .filter((item) => item.name);
  }

  const fallbackName = String(body.productName || '').trim();
  if (!fallbackName) {
    return [];
  }

  const fallbackImg = String(body.productImageUrl || body.image_url || '').trim();
  const isCustomFallback = Boolean(body.isCustomOrder || fallbackName.toLowerCase().includes('custom'));

  return [{
    name:      fallbackName,
    productId: String(body.productId || '').trim(),
    productType: isCustomFallback ? 'custom' : '',
    quantity:  Number(body.quantity) > 0 ? Number(body.quantity) : 1,
    price:     Number(body.price) >= 0 ? Number(body.price) : 0,
    image_url: fallbackImg,
    isCustom:  isCustomFallback,
    uploadedImageUrl: isCustomFallback ? fallbackImg : '',
    customStatus: 'pending',
  }];
}

function toDeliveryOrder(orderDoc) {
  const order = orderDoc?.toObject ? orderDoc.toObject() : orderDoc;

  const products = Array.isArray(order.products) && order.products.length > 0
    ? order.products
    : [{
        name: order.productName || 'Unknown Product',
        quantity: order.quantity || 1,
        price: order.price || 0,
        image_url: order.productImageUrl || '',
      }];

  const computedSubtotal = products.reduce(
    (sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 1)),
    0
  );
  const deliveryCharge = Number.isFinite(Number(order.deliveryCharge))
    ? Number(order.deliveryCharge)
    : Math.max(0, Number(order.total || 0) - computedSubtotal);
  const subtotal = Number.isFinite(Number(order.subtotal)) && Number(order.subtotal) > 0
    ? Number(order.subtotal)
    : computedSubtotal;

  return {
    _id: order._id,
    id: order.orderId,
    orderId: order.orderId,
    customer_name: order.customerName,
    customerName: order.customerName,
    phone: order.phone,
    address: order.address,
    district: order.district,
    status: order.status,
    payment_method: order.paymentMethod,
    paymentMethod: order.paymentMethod,
    courier: order.courier || '',
    tracking_id: order.trackingId || '',
    trackingId: order.trackingId || '',
    delivery_agent: order.deliveryAgent || '',
    deliveryAgent: order.deliveryAgent || '',
    subtotal,
    deliveryCharge,
    total: Number(order.total || 0),
    products,
    adminNote: order.adminNote || '',
    attribution: order.attribution || undefined,
    statusTimeline: Array.isArray(order.statusTimeline) ? order.statusTimeline : [],
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

/* ─── Rate limiter: 5 orders / IP / hour ─────────────────────────────────── */
const orderRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyGenerator: (req) =>
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.socket.remoteAddress ||
    'unknown',
  message: {
    success: false,
    message: '⚠️ Too many orders from this IP. Please try again in an hour.',
    error: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/* ─── Validation rules ────────────────────────────────────────────────────── */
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

const PAYMENT_METHODS = ['Cash On Delivery', 'bKash', 'Nagad'];

const createOrderValidators = [
  body('customerName').trim().notEmpty().withMessage('Full name is required'),
  body('phone')
    .trim()
    .matches(/^01[3-9]\d{8}$/)
    .withMessage('Enter a valid Bangladesh mobile number (01XXXXXXXXX)'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email'),
  body('district').trim().isIn(BD_DISTRICTS).withMessage('Select a valid district'),
  body('address').trim().notEmpty().withMessage('Delivery address is required'),
  body('productName').trim().notEmpty().withMessage('Product name is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Select a valid payment method'),
  body('productImageUrl').optional({ checkFalsy: true }).isURL().withMessage('Product image must be a valid URL'),
  body('products').optional().isArray({ min: 1 }).withMessage('Products must be a non-empty array'),
  body('products.*.name').optional().trim().notEmpty().withMessage('Each product name is required'),
  body('products.*.quantity').optional().isInt({ min: 1 }).withMessage('Each product quantity must be at least 1'),
  body('products.*.price').optional().isFloat({ min: 0 }).withMessage('Each product price must be valid'),
  body('products.*.image_url').optional({ checkFalsy: true }).isURL().withMessage('Each product image_url must be a valid URL'),
  body('transactionId').optional().trim(),
];

/* ─── Helper: build OrderID ───────────────────────────────────────────────── */
async function generateOrderId() {
  const now     = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  const seq     = await nextDailySeq(dateStr);
  const padded  = String(seq).padStart(4, '0');
  return `VYBE-${dateStr}-${padded}`;
}

/* ─── Helper: get client IP ───────────────────────────────────────────────── */
function getClientIP(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.socket.remoteAddress ||
    'unknown'
  );
}

function sanitizeAttribution(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const cleaned = {
    utm_source:   String(raw.utm_source || '').trim().slice(0, 120),
    utm_medium:   String(raw.utm_medium || '').trim().slice(0, 120),
    utm_campaign: String(raw.utm_campaign || '').trim().slice(0, 120),
    utm_content:  String(raw.utm_content || '').trim().slice(0, 120),
    utm_term:     String(raw.utm_term || '').trim().slice(0, 120),
    fbclid:       String(raw.fbclid || '').trim().slice(0, 200),
    landingPage:  String(raw.landingPage || '').trim().slice(0, 300),
    referrer:     String(raw.referrer || '').trim().slice(0, 300),
  };
  return Object.values(cleaned).some(Boolean) ? cleaned : undefined;
}

/* ═══════════════════════════════════════════════════════════════════════════
   PUBLIC ROUTE: Create pipeline order
   POST /api/pipeline/create
═══════════════════════════════════════════════════════════════════════════ */
router.post('/create', orderRateLimiter, createOrderValidators, async (req, res) => {
  /* 1. Validate */
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const {
      customerName, phone, email = '',
      district, address, orderNotes = '',
      productId = '', productName,
      productImageUrl = '',
      quantity, price,
      paymentMethod,
      transactionId = '',
      pageUrl = '',
      products: productsInput = [],
      deliveryCharge: deliveryChargeInput,
      browser = {},  // { fbp, fbc } from client Meta Pixel cookies
      attribution: rawAttribution,
    } = req.body;
    const attribution = sanitizeAttribution(rawAttribution);

    const qty = parseInt(quantity, 10);
    const prc = parseFloat(price);
    const normalizedProducts = buildProductsFromPayload({
      products: productsInput,
      productName,
      productId,
      quantity,
      price,
      productImageUrl,
    });
    const subtotal = +normalizedProducts
      .reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)
      .toFixed(2);
    const fallbackSubtotal = +(qty * prc).toFixed(2);
    const selectedSubtotal = subtotal > 0 ? subtotal : fallbackSubtotal;

    const totalQty =
      normalizedProducts.reduce((sum, item) => sum + Number(item.quantity || 1), 0) || qty;
    const discountPct =
      totalQty >= 10 ? 15 : totalQty >= 5 ? 10 : totalQty >= 2 ? 5 : 0;
    const bundleDiscount = Math.round((selectedSubtotal * discountPct) / 100);
    const netSubtotal = Math.max(0, +(selectedSubtotal - bundleDiscount).toFixed(2));

    const hasExplicitDelivery =
      deliveryChargeInput !== undefined &&
      deliveryChargeInput !== '' &&
      Number.isFinite(Number(deliveryChargeInput)) &&
      Number(deliveryChargeInput) >= 0;
    const deliveryCharge = hasExplicitDelivery
      ? Number(deliveryChargeInput)
      : (district === 'Dhaka' ? 100 : 140);
    const total = +(netSubtotal + deliveryCharge).toFixed(2);

    /* 2. Check per-IP hourly limit in DB (secondary check) */
    const ip        = getClientIP(req);
    const oneHrAgo  = new Date(Date.now() - 60 * 60 * 1000);
    const ipCount   = await PipelineOrder.countDocuments({
      ipAddress: ip,
      createdAt: { $gte: oneHrAgo },
    });
    if (ipCount >= 5) {
      return res.status(429).json({
        success: false,
        message: '⚠️ Too many orders from your network. Please try again in an hour.',
      });
    }

    /* 3. Generate Order ID */
    const orderId = await generateOrderId();

    const isCustomOrder = Boolean(
      req.body.isCustomOrder ||
      normalizedProducts.some(
        (p) => p.isCustom || p.productType === 'custom' || p.uploadedImageUrl
      )
    );

    /* 4. Persist to MongoDB */
    const newOrder = await PipelineOrder.create({
      orderId,
      customerName, phone, email,
      district, address, orderNotes,
      productId, productName,
      productImageUrl,
      quantity: qty, price: prc, total,
      subtotal: selectedSubtotal,
      deliveryCharge,
      isCustomOrder,
      products: normalizedProducts,
      paymentMethod,
      transactionId,
      status: 'Pending',
      statusTimeline: [{ status: 'Pending', changedBy: 'System', note: 'Order created' }],
      ipAddress: ip,
      userAgent: req.headers['user-agent'] || '',
      pageUrl,
      ...(attribution ? { attribution } : {}),
    });

    /* 5. Sync to Google Sheets (non-blocking) */
    appendOrderToSheet(newOrder.toObject())
      .then((result) => {
        if (result.success) {
          return PipelineOrder.findByIdAndUpdate(newOrder._id, { syncedToSheets: true }).exec();
        }
        return null;
      })
      .catch((err) => {
        console.error('[Sheets] Sync failed:', err.message);
      });

    /* 6. WhatsApp notification (non-blocking) */
    sendOrderNotification(newOrder.toObject())
      .then((result) => {
        if (result.success) {
          return PipelineOrder.findByIdAndUpdate(newOrder._id, { whatsappSent: true }).exec();
        }
        return null;
      })
      .catch((err) => {
        console.error('[WhatsApp] Notification failed:', err.message);
      });

    /* 7. Telegram notification (non-blocking) */
    sendTelegramOrderNotification(newOrder.toObject()).catch(err => {
      console.error('[Telegram] Notification failed:', err);
    });

    /* 8. Meta CAPI Purchase event (non-blocking) */
    sendCapiPurchase(newOrder.toObject(), {
      clientIp: ip,
      userAgent: req.headers['user-agent'] || '',
      browser,  // { fbp, fbc } from client
    }).catch(err => {
      console.error('[CAPI] Purchase send failed:', err.message);
    });

    /* 8b. Customer confirmation email via Resend (non-blocking, when email provided) */
    if (newOrder.email) {
      sendPipelineOrderConfirmation(newOrder.toObject()).catch((err) => {
        console.error('[Email] Order confirmation failed:', err.message);
      });
    }

    /* 9. Respond immediately */
    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      orderId,
      order: {
        orderId,
        customerName,
        productName,
        quantity: qty,
        products: normalizedProducts,
        productImageUrl,
        subtotal: selectedSubtotal,
        deliveryCharge,
        total,
        paymentMethod,
        transactionId,
        status: 'Pending',
      },
    });
  } catch (err) {
    console.error('[Pipeline] Create order error:', err);
    return res.status(500).json({ success: false, message: 'Failed to place order. Please try again.' });
  }
});

/* ═══════════════════════════════════════════════════════════════════════════
   CUSTOMER ROUTE: orders placed through Quick Checkout by the signed-in user
   GET /api/pipeline/my-orders   (JWT, any role)
   Matched only on verified identifiers: phone (OTP/profile) and verified email.
═══════════════════════════════════════════════════════════════════════════ */
function normalizeBdPhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(3);
  if (digits.length === 10 && digits.startsWith('1')) digits = `0${digits}`;
  return /^01[3-9]\d{8}$/.test(digits) ? digits : '';
}

router.get('/my-orders', protect, async (req, res) => {
  try {
    const phone = normalizeBdPhone(req.user?.phone);
    const email = req.user?.emailVerified === true && req.user?.email
      ? String(req.user.email).toLowerCase().trim()
      : '';

    const or = [];
    if (phone) or.push({ phone });
    if (email) or.push({ email });
    if (or.length === 0) return res.json({ success: true, data: [], count: 0 });

    const docs = await PipelineOrder.find({ $or: or })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const data = docs.map((o) => ({
      _id: o._id,
      orderId: o.orderId,
      status: o.status,
      createdAt: o.createdAt,
      subtotal: o.subtotal || 0,
      deliveryCharge: o.deliveryCharge || 0,
      total: o.total || 0,
      paymentMethod: o.paymentMethod,
      district: o.district,
      address: o.address,
      courier: o.courier || '',
      trackingId: o.trackingId || '',
      isCustomOrder: Boolean(o.isCustomOrder),
      products: (Array.isArray(o.products) && o.products.length > 0
        ? o.products
        : [{ name: o.productName, quantity: o.quantity, price: o.price, image_url: o.productImageUrl }]
      ).map((p) => ({
        name: p.name,
        productId: p.productId || '',
        size: p.size || '',
        tier: p.tier || '',
        frame: p.frame || '',
        frameColor: p.frameColor || '',
        quantity: p.quantity || 1,
        price: p.price || 0,
        image_url: p.image_url || '',
        isCustom: Boolean(p.isCustom),
        uploadedImageUrl: p.uploadedImageUrl || '',
        textOverlay: p.textOverlay || '',
        customStatus: p.customStatus || '',
        rejectionReason: p.rejectionReason || '',
      })),
      statusTimeline: (o.statusTimeline || []).map((t) => ({
        status: t.status,
        changedAt: t.changedAt,
        note: t.note || '',
      })),
    }));

    res.json({ success: true, data, count: data.length });
  } catch (err) {
    console.error('[Pipeline] my-orders error:', err);
    res.status(500).json({ success: false, message: 'Failed to load your orders' });
  }
});

/* ═══════════════════════════════════════════════════════════════════════════
   ADMIN ROUTES  — all protected
═══════════════════════════════════════════════════════════════════════════ */
router.use(protect, authorize('admin'));

/* GET /api/pipeline/orders  – List with filters + search + pagination */
router.get('/orders', async (req, res) => {
  try {
    const {
      status, courier, phone, orderId: orderIdSearch,
      district,
      page = 1, limit = 50,
    } = req.query;

    const filter = {};
    if (status) {
      if (status === 'All') {
        delete filter.status;
      } else {
        filter.status = status;
      }
    }
    if (courier) filter.courier = courier;
    if (district) filter.district = district;
    if (phone) {
      const escapedPhone = String(phone).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.phone = { $regex: escapedPhone, $options: 'i' };
    }
    if (orderIdSearch) {
      const escapedOrderId = String(orderIdSearch).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.orderId = { $regex: escapedOrderId, $options: 'i' };
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const skip = (pageNum - 1) * limitNum;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [total, todayTotal, statusCountsAgg, orders] = await Promise.all([
      PipelineOrder.countDocuments(filter),
      PipelineOrder.countDocuments({ createdAt: { $gte: todayStart } }),
      PipelineOrder.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      PipelineOrder.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    const statusCounts = statusCountsAgg.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    const pendingCount = statusCounts.Pending || 0;
    const processingCount = statusCounts.Processing || 0;
    const shippedCount = statusCounts.Shipped || 0;
    const deliveredCount = statusCounts.Delivered || 0;

    return res.json({
      success: true,
      orders: orders.map(toDeliveryOrder),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      summary: {
        todayTotal,
        pending: pendingCount,
        processing: processingCount,
        shipped: shippedCount,
        delivered: deliveredCount,
      },
      statusCounts,
    });
  } catch (err) {
    console.error('[Pipeline] List orders error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch orders.' });
  }
});

/* GET /api/pipeline/orders/:id */
router.get('/orders/:id', async (req, res) => {
  try {
    const order = await PipelineOrder.findOne({ orderId: req.params.id }).lean();
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    return res.json({ success: true, order: toDeliveryOrder(order) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/* PATCH /api/pipeline/orders/:id/status  – Update status */
router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { status, adminNote, changedBy = 'Admin' } = req.body;
    if (!DELIVERY_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const order = await PipelineOrder.findOne({ orderId: req.params.id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    order.status = status;
    if (adminNote) {
      order.adminNote = adminNote;
    }
    order.statusTimeline = Array.isArray(order.statusTimeline) ? order.statusTimeline : [];
    order.statusTimeline.push({
      status,
      note: adminNote || '',
      changedBy,
      changedAt: new Date(),
    });
    await order.save();

    // Sync to Google Sheets
    updateOrderInSheet(order.orderId, { status, adminNote });

    // WhatsApp status notification
    sendStatusNotification(order.toObject(), status);

    // Email status notification (non-blocking, when email provided)
    sendPipelineStatusUpdate(order.toObject(), { status, note: adminNote }).catch((err) => {
      console.error('[Email] Status update failed:', err.message);
    });

    return res.json({ success: true, order: toDeliveryOrder(order) });
  } catch (err) {
    console.error('[Pipeline] Status update error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/* POST /api/pipeline/orders/:id/courier  – Assign courier & dispatch */
router.post('/orders/:id/courier', async (req, res) => {
  try {
    const { courier, trackingId: manualTrackingId = '', deliveryAgent = '' } = req.body;
    if (!SUPPORTED_COURIERS.includes(courier)) {
      return res.status(400).json({
        success: false,
        message: `Invalid courier. Supported: ${SUPPORTED_COURIERS.join(', ')}`,
      });
    }

    const order = await PipelineOrder.findOne({ orderId: req.params.id });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Call courier API
    let trackingId = '';
    let courierOrderId = '';
    try {
      const result    = await courierAdapter.createDeliveryOrder(courier, order.toObject());
      trackingId      = result.trackingId;
      courierOrderId  = result.courierOrderId;
    } catch (courierErr) {
      console.error('[Pipeline] Courier API error:', courierErr.message);
      // Allow saving courier assignment even if API fails (manual fallback)
    }

    order.courier       = courier;
    order.trackingId    = trackingId || String(manualTrackingId || '').trim();
    order.deliveryAgent = String(deliveryAgent || '').trim();
    order.courierOrderId = courierOrderId;
    order.status        = 'Shipped';
    order.statusTimeline = Array.isArray(order.statusTimeline) ? order.statusTimeline : [];
    order.statusTimeline.push({
      status: 'Shipped',
      note: `Assigned to ${courier}`,
      changedBy: 'Admin',
      changedAt: new Date(),
    });
    await order.save();

    updateOrderInSheet(order.orderId, {
      courier, trackingId: order.trackingId, status: 'Shipped',
    });
    sendStatusNotification(order.toObject(), 'Shipped');

    sendPipelineStatusUpdate(order.toObject(), {
      status: 'Shipped',
      note: `Dispatched via ${courier}`,
      trackingNumber: order.trackingId,
      courier,
    }).catch((err) => {
      console.error('[Email] Status update failed:', err.message);
    });

    return res.json({
      success: true,
      order: toDeliveryOrder(order),
      trackingId: order.trackingId,
      courierOrderId,
    });
  } catch (err) {
    console.error('[Pipeline] Assign courier error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Compatibility API requested by delivery operations spec
router.post('/orders/update-status', async (req, res) => {
  try {
    const { id, orderId, status, adminNote = '', changedBy = 'Admin' } = req.body;
    const targetId = orderId || id;
    if (!targetId) {
      return res.status(400).json({ success: false, message: 'Order id is required.' });
    }
    if (!DELIVERY_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const order = await PipelineOrder.findOne({ orderId: targetId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    order.status = status;
    if (adminNote) {
      order.adminNote = adminNote;
    }
    order.statusTimeline = Array.isArray(order.statusTimeline) ? order.statusTimeline : [];
    order.statusTimeline.push({ status, note: adminNote, changedBy, changedAt: new Date() });
    await order.save();

    updateOrderInSheet(order.orderId, { status, adminNote });
    sendStatusNotification(order.toObject(), status);

    sendPipelineStatusUpdate(order.toObject(), { status, note: adminNote }).catch((err) => {
      console.error('[Email] Status update failed:', err.message);
    });

    return res.json({ success: true, order: toDeliveryOrder(order) });
  } catch (err) {
    console.error('[Pipeline] Compatibility update-status error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Compatibility API requested by delivery operations spec
router.post('/orders/assign-courier', async (req, res) => {
  try {
    const {
      id,
      orderId,
      courier,
      tracking_id: trackingIdInput = '',
      delivery_agent: deliveryAgent = '',
    } = req.body;
    const targetId = orderId || id;
    if (!targetId) {
      return res.status(400).json({ success: false, message: 'Order id is required.' });
    }
    if (!SUPPORTED_COURIERS.includes(courier)) {
      return res.status(400).json({
        success: false,
        message: `Invalid courier. Supported: ${SUPPORTED_COURIERS.join(', ')}`,
      });
    }

    const order = await PipelineOrder.findOne({ orderId: targetId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    let trackingId = String(trackingIdInput || '').trim();
    let courierOrderId = '';

    if (!trackingId) {
      try {
        const result = await courierAdapter.createDeliveryOrder(courier, order.toObject());
        trackingId = result.trackingId || '';
        courierOrderId = result.courierOrderId || '';
      } catch (courierErr) {
        console.error('[Pipeline] Compatibility courier API error:', courierErr.message);
      }
    }

    order.courier = courier;
    order.trackingId = trackingId;
    order.courierOrderId = courierOrderId;
    order.deliveryAgent = String(deliveryAgent || '').trim();
    order.status = 'Shipped';
    order.statusTimeline = Array.isArray(order.statusTimeline) ? order.statusTimeline : [];
    order.statusTimeline.push({
      status: 'Shipped',
      note: `Assigned to ${courier}`,
      changedBy: 'Admin',
      changedAt: new Date(),
    });
    await order.save();

    updateOrderInSheet(order.orderId, { courier, trackingId, status: 'Shipped' });
    sendStatusNotification(order.toObject(), 'Shipped');

    sendPipelineStatusUpdate(order.toObject(), {
      status: 'Shipped',
      note: `Dispatched via ${courier}`,
      trackingNumber: order.trackingId,
      courier,
    }).catch((err) => {
      console.error('[Email] Status update failed:', err.message);
    });

    return res.json({
      success: true,
      order: toDeliveryOrder(order),
      trackingId,
      courierOrderId,
    });
  } catch (err) {
    console.error('[Pipeline] Compatibility assign-courier error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
