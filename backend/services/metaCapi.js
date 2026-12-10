/**
 * metaCapi.js — Meta Conversions API (CAPI) v20.0 service
 *
 * Handles server-side event firing for vybebd.store.
 * Tokens NEVER leave the backend. All PII is SHA-256 hashed before sending.
 * Outbound requests use an AbortController 4000 ms timeout and non-fatal
 * try/catch handling so Meta latency/errors never delay checkout responses.
 */

import crypto from 'crypto';

const API_VERSION = 'v20.0';
const CAPI_TIMEOUT_MS = 4000;

function getCapiConfig() {
  const pixelId = (process.env.META_PIXEL_ID || '').trim();
  const accessToken = (process.env.META_ACCESS_TOKEN || '').trim();
  const testEventCode = (process.env.META_TEST_EVENT_CODE || '').trim();
  return {
    pixelId,
    accessToken,
    testEventCode,
    url: pixelId ? `https://graph.facebook.com/${API_VERSION}/${pixelId}/events` : '',
  };
}

/* ─── Hashing ─────────────────────────────────────────────────────────────── */
export function sha256(value) {
  return crypto.createHash('sha256').update(String(value).trim().toLowerCase()).digest('hex');
}

/**
 * Normalise a Bangladeshi mobile number to international format without `+`.
 */
function normaliseBDPhone(phone = '') {
  const raw = String(phone).replace(/\s+/g, '').replace(/^\+/, '');
  if (raw.startsWith('880')) return raw;
  if (raw.startsWith('01')) return `880${raw}`;
  return raw;
}

/**
 * Build user_data payload from order.
 * All PII fields are SHA-256 hashed as required by Meta.
 */
function buildUserData(order, clientIp = '', userAgent = '', browser = {}) {
  const userData = {
    client_ip_address: clientIp || order.ipAddress || '',
    client_user_agent: userAgent || '',
  };

  if (order.phone) {
    userData.ph = [sha256(normaliseBDPhone(order.phone))];
  }
  if (order.email) {
    userData.em = [sha256(order.email)];
  }
  if (order.customerName) {
    const parts = String(order.customerName).trim().split(/\s+/);
    userData.fn = [sha256(parts[0] || '')];
    if (parts.length > 1) {
      userData.ln = [sha256(parts.slice(1).join(' '))];
    }
  }
  if (browser.fbp) userData.fbp = browser.fbp;
  if (browser.fbc) userData.fbc = browser.fbc;

  userData.country = [sha256('bd')];

  return userData;
}

/* ─── Non-blocking HTTP sender with 4000ms AbortController timeout ────────── */
async function postToMetaCapi(body, label = 'Event') {
  const { pixelId, accessToken, testEventCode, url } = getCapiConfig();
  if (!pixelId || !accessToken) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[CAPI] META_PIXEL_ID or META_ACCESS_TOKEN not set — skipping ${label}.`);
    }
    return;
  }

  const payload = testEventCode ? { ...body, test_event_code: testEventCode } : body;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CAPI_TIMEOUT_MS);

  try {
    const res = await fetch(`${url}?access_token=${accessToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = await res.json();
    if (!res.ok) {
      console.error(`[CAPI] ${label} error:`, JSON.stringify(json));
    } else if (process.env.NODE_ENV !== 'production' || label.startsWith('Purchase')) {
      console.log(`[CAPI] ${label} sent — events_received=${json.events_received ?? '?'}`);
    }
  } catch (err) {
    const reason = err?.name === 'AbortError' ? `timeout after ${CAPI_TIMEOUT_MS}ms` : err.message;
    console.error(`[CAPI] ${label} failed (${reason})`);
  } finally {
    clearTimeout(timer);
  }
}

/* ─── Purchase event ──────────────────────────────────────────────────────── */
export async function sendCapiPurchase(order, options = {}) {
  const { clientIp = '', userAgent = '', browser = {} } = options;

  const products = Array.isArray(order.products) && order.products.length > 0
    ? order.products
    : [{ productId: order.productId || '', quantity: order.quantity || 1, price: order.price || 0 }];

  const contents = products.map((p) => ({
    id: String(p.productId || p.id || ''),
    quantity: Number(p.quantity || 1),
    item_price: Number(p.price || 0),
  }));

  const customData = {
    currency: 'BDT',
    value: Number(order.total || 0),
    order_id: String(order.orderId),
    content_type: 'product',
    content_ids: contents.map((c) => c.id).filter(Boolean),
    contents,
    payment_method: order.paymentMethod || '',
  };

  const event = {
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    action_source: 'website',
    event_source_url: order.pageUrl || 'https://vybebd.store/checkout',
    event_id: `purchase_${order.orderId}`,
    user_data: buildUserData(order, clientIp, userAgent, browser),
    custom_data: customData,
  };

  await postToMetaCapi({ data: [event] }, `Purchase orderId=${order.orderId}`);
}

/* ─── Generic CAPI event sender (PageView, ViewContent, AddToCart, etc.) ─── */
export async function sendCapiEvent(eventName, eventData = {}) {
  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    action_source: eventData.actionSource || 'website',
    event_source_url: eventData.eventSourceUrl || 'https://vybebd.store',
    user_data: eventData.userData || {},
    custom_data: eventData.customData || {},
  };
  if (eventData.eventId) event.event_id = eventData.eventId;

  await postToMetaCapi({ data: [event] }, eventName);
}
