/**
 * metaPixel.js — Unified Meta Pixel (client) + CAPI relay for vybebd.store
 *
 * Features:
 *  - Async Pixel initialization with reliable ID resolution
 *  - SPA-safe PageView (fires once per pathname)
 *  - Unified trackEvent(eventName, eventData, options) generating a shared event_id
 *    for browser fbq(..., { eventID }) + POST /api/analytics/event deduplication
 *  - Reads _fbp / _fbc cookies (falls back to attribution.fbclid for _fbc)
 *  - Attaches persistent UTM/fbclid attribution to every server event
 */

import { getAttribution } from './attribution';

/* ─── Config ──────────────────────────────────────────────────────────────── */
const FALLBACK_PIXEL_ID = '1246045817654160';
const ENV_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
const PIXEL_ID = ENV_PIXEL_ID || FALLBACK_PIXEL_ID;

const PRODUCTION_API_URL = 'https://vybe-backend-93eu.onrender.com/api';

function resolveApiBase() {
  if (import.meta.env.PROD) {
    return PRODUCTION_API_URL;
  }
  const envUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (!envUrl || envUrl.startsWith('/')) {
    return 'http://localhost:5001/api';
  }
  return envUrl;
}

const API_BASE = resolveApiBase();

/* ─── Internal state ──────────────────────────────────────────────────────── */
let _initialized = false;
let _lastPageViewPath = null;

// Debounce / fired-once guards
const _firedPurchase = new Set();
const _firedAddToCart = new Set();

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
export function generateEventId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function sendServerAnalyticsEvent(body) {
  if (typeof fetch === 'undefined') return;
  try {
    fetch(`${API_BASE}/analytics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    // Non-blocking: analytics never breaks storefront UX
  }
}

/* ─── Init ────────────────────────────────────────────────────────────────── */
/**
 * Injects the Meta Pixel base code asynchronously.
 * Safe to call multiple times — idempotent.
 */
export function initMetaPixel() {
  if (typeof window === 'undefined' || _initialized) return;
  if (!ENV_PIXEL_ID && import.meta.env.DEV) {
    console.warn('[MetaPixel] VITE_META_PIXEL_ID is missing — using fallback Pixel ID.');
  }
  if (!PIXEL_ID) return;
  _initialized = true;

  /* eslint-disable */
  (function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = '2.0';
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(
    window,
    document,
    'script',
    'https://connect.facebook.net/en_US/fbevents.js'
  );
  /* eslint-enable */

  window.fbq('init', PIXEL_ID);
}

/* ─── Browser context helper ──────────────────────────────────────────────── */
/**
 * Returns { fbp, fbc } from Meta first-party cookies, building _fbc from stored
 * fbclid if the cookie is not yet set.
 */
export function getMetaBrowserContext() {
  if (typeof document === 'undefined') return { fbp: '', fbc: '' };

  const cookies = document.cookie.split(';').reduce((acc, c) => {
    const idx = c.indexOf('=');
    if (idx > 0) {
      const k = c.slice(0, idx).trim();
      const v = c.slice(idx + 1).trim();
      if (k) acc[k] = v;
    }
    return acc;
  }, {});

  let fbc = cookies._fbc || '';
  if (!fbc) {
    const attr = getAttribution();
    if (attr?.fbclid) {
      fbc = `fb.1.${attr.capturedAt || Date.now()}.${attr.fbclid}`;
    }
  }

  return {
    fbp: cookies._fbp || '',
    fbc,
  };
}

/* ─── Unified event wrapper ───────────────────────────────────────────────── */
/**
 * Fires a browser Meta Pixel event AND relays matching event_id + fbp/fbc +
 * attribution to POST /api/analytics/event for CAPI deduplication.
 *
 * @param {string} eventName
 * @param {object} eventData
 * @param {object|string|null} optionsOrEventId - { eventId, skipServer, internalEvent } or legacy string eventId
 */
export function trackEvent(eventName, eventData = {}, optionsOrEventId = {}) {
  if (typeof window === 'undefined') return null;

  if (!_initialized) {
    initMetaPixel();
  }

  const opts =
    typeof optionsOrEventId === 'string'
      ? { eventId: optionsOrEventId }
      : optionsOrEventId || {};

  const eventId = opts.eventId || generateEventId();

  if (window.fbq && PIXEL_ID) {
    window.fbq('track', eventName, eventData, { eventID: eventId });
  }

  if (!opts.skipServer) {
    const { fbp, fbc } = getMetaBrowserContext();
    const attribution = getAttribution();
    let sessionId;
    try {
      sessionId = window.sessionStorage.getItem('vybe_sid') || undefined;
    } catch {
      sessionId = undefined;
    }

    sendServerAnalyticsEvent({
      event_id: eventId,
      event_name: eventName,
      event_source_url: window.location.href,
      fbp,
      fbc,
      attribution,
      payload: eventData,
      ...(sessionId ? { sessionId } : {}),
      ...(opts.internalEvent || {}),
    });
  }

  return eventId;
}

/* ─── SPA PageView ────────────────────────────────────────────────────────── */
export function trackPageView(pathname) {
  if (typeof window === 'undefined' || !PIXEL_ID) return;
  if (_lastPageViewPath === pathname) return;
  _lastPageViewPath = pathname;
  trackEvent('PageView', {});
}

/* ─── Payload formatters ──────────────────────────────────────────────────── */
export function formatProductPayload(product, quantity = 1) {
  const id = String(product?._id || product?.id || product?.sku || '');
  const name = product?.name || product?.title || '';
  const price = Number(product?.price || product?.discountPrice || product?.basePrice || 0);
  const qty = Number(quantity) || 1;
  return {
    content_ids: [id].filter(Boolean),
    content_name: name,
    content_type: 'product',
    currency: 'BDT',
    value: price * qty,
    contents: [{ id, quantity: qty, item_price: price }],
  };
}

export function formatCartPayload(items = [], total = 0) {
  return {
    content_ids: items
      .map((i) => String(i.product?._id || i.product?.id || ''))
      .filter(Boolean),
    content_type: 'product',
    currency: 'BDT',
    value: Number(total),
    num_items: items.reduce((s, i) => s + Number(i.quantity || 1), 0),
    contents: items.map((i) => ({
      id: String(i.product?._id || i.product?.id || ''),
      quantity: Number(i.quantity || 1),
      item_price: Number(i.product?.price || i.product?.basePrice || 0),
    })),
  };
}

export function formatPurchasePayload(orderId, products = [], total = 0, currency = 'BDT') {
  return {
    content_ids: products
      .map((p) => String(p.productId || p.id || ''))
      .filter(Boolean),
    content_type: 'product',
    currency,
    value: Number(total),
    order_id: String(orderId),
    contents: products.map((p) => ({
      id: String(p.productId || p.id || ''),
      quantity: Number(p.quantity || 1),
      item_price: Number(p.price || 0),
    })),
  };
}

/* ─── Deduplication-safe event wrappers ───────────────────────────────────── */
export function trackViewContent(product) {
  if (!product) return;
  trackEvent('ViewContent', formatProductPayload(product, 1), {
    internalEvent: {
      eventType: 'product_view',
      productId: product._id || product.id,
      productName: product.name,
      productCategory: product.category,
      price: Number(product.basePrice || 0),
    },
  });
}

export function trackAddToCart(product, quantity = 1, unitPrice) {
  if (!product) return;
  const bucket = Math.floor(Date.now() / 2000);
  const guardKey = `${String(product._id || product.id)}_${bucket}`;
  if (_firedAddToCart.has(guardKey)) return;
  _firedAddToCart.add(guardKey);
  setTimeout(() => _firedAddToCart.delete(guardKey), 4000);

  const resolvedPrice = Number(unitPrice ?? product.price ?? product.basePrice ?? 0);
  trackEvent(
    'AddToCart',
    formatProductPayload({ ...product, price: resolvedPrice }, quantity),
    {
      internalEvent: {
        eventType: 'add_to_cart',
        productId: product._id || product.id,
        productName: product.name,
        productCategory: product.category,
        quantity: Number(quantity) || 1,
        price: resolvedPrice,
      },
    }
  );
}

export function trackInitiateCheckout(items = [], total = 0) {
  trackEvent('InitiateCheckout', formatCartPayload(items, total));
}

/**
 * Purchase — deterministic event_id: `purchase_${orderId}`.
 * Matches backend metaCapi.js sendCapiPurchase (skipServer avoids double CAPI).
 */
export function trackPurchase(orderId, products = [], total = 0) {
  if (!orderId) return;

  const eventId = `purchase_${orderId}`;

  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(eventId)) return;
  if (_firedPurchase.has(eventId)) return;

  _firedPurchase.add(eventId);
  try {
    sessionStorage.setItem(eventId, '1');
  } catch {
    // Ignore storage errors in restricted environments
  }

  trackEvent('Purchase', formatPurchasePayload(orderId, products, total), {
    eventId,
    skipServer: true,
  });
}
