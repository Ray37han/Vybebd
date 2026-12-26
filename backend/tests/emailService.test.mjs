import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

process.env.RESEND_API_KEY = process.env.RESEND_API_KEY || 're_test_dummy';

const { buildOrderConfirmationEmail, sendPipelineOrderConfirmation } = await import(
  '../utils/emailService.js'
);

describe('buildOrderConfirmationEmail', () => {
  it('renders Swiss-editorial receipt for PipelineOrder with bundle discount, thumbnail, and WhatsApp link', () => {
    const order = {
      orderId: 'VYBE-20261227-0042',
      customerName: 'Arif Rahman',
      phone: '01712345678',
      district: 'Dhaka',
      address: 'House 12, Road 4, Dhanmondi',
      paymentMethod: 'bKash',
      transactionId: 'TRX998877',
      products: [
        {
          name: 'MONZA CIRCUIT',
          size: 'A3',
          tier: 'Premium',
          frame: 'Black',
          quantity: 1,
          price: 980,
          image_url: 'https://res.cloudinary.com/demo/image/upload/monza.jpg',
        },
        {
          name: 'LEWIS HAMILTON',
          size: 'A4',
          tier: 'Standard',
          frame: 'No Frame',
          quantity: 1,
          price: 470,
        },
      ],
      subtotal: 1377,
      deliveryCharge: 100,
      total: 1477,
      createdAt: '2026-12-27T01:00:00.000Z',
    };

    const { subject, html, text } = buildOrderConfirmationEmail(order, 'pipeline');
    assert.equal(subject, 'Order Confirmed — VYBE-20261227-0042 | VYBE');
    assert.match(html, /VYBE-20261227-0042/);
    assert.match(html, /Bundle Offer/);
    assert.match(html, /-৳73/);
    assert.match(html, /৳1,477/);
    assert.match(html, /https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/monza\.jpg/);
    assert.match(html, /1–2 business days/);
    assert.match(html, /TRX998877/);
    assert.match(html, /support@vybe\.bd/);
    assert.match(html, /wa\.me\/8801410809138/);
    assert.doesNotMatch(html, /vybebd\.store|support@vybe\.com|01747809138|#667eea/);

    assert.match(text, /VYBE-20261227-0042/);
    assert.match(text, /Bundle Offer: -৳73/);
    assert.match(text, /Total Payable: ৳1,477/);
    assert.match(text, /support@vybe\.bd/);
  });

  it('normalizes legacy authenticated Order shape to the same template', () => {
    const legacy = {
      orderNumber: 'VYBE17000001',
      shippingAddress: {
        name: 'Nadia Karim',
        phone: '+8801711223344',
        street: '14 Station Road',
        city: 'Chattogram',
      },
      paymentMethod: 'bkash',
      paymentInfo: { status: 'pending' },
      hasCustomItems: true,
      items: [
        {
          product: { name: 'Custom Portrait' },
          size: 'A3',
          tier: 'Standard',
          frame: 'Woody',
          quantity: 1,
          price: 849,
        },
      ],
      pricing: { subtotal: 849, shippingCost: 140, total: 989 },
    };

    const { subject, html, text } = buildOrderConfirmationEmail(legacy, 'order');
    assert.equal(subject, 'Order Confirmed — VYBE17000001 | VYBE');
    assert.match(html, /CUSTOM STUDIO · QA REVIEW/);
    assert.match(html, /2–4 business days/);
    assert.match(html, /01410809138/);
    assert.match(html, /৳989/);
    assert.match(text, /Custom Studio QA/);
  });

  it('escapes HTML/XSS payloads and strips non-https image URLs', () => {
    const dirty = {
      orderId: 'VYBE-XSS-1',
      customerName: '<script>alert(1)</script>',
      address: '<b>Bad</b>',
      district: 'Dhaka',
      products: [
        {
          name: '<img src=x onerror=alert(2)>',
          price: 500,
          quantity: 1,
          image_url: 'javascript:alert(3)',
        },
      ],
      subtotal: 500,
      deliveryCharge: 100,
      total: 600,
    };

    const { html } = buildOrderConfirmationEmail(dirty, 'pipeline');
    assert.doesNotMatch(html, /<script>|<img\s+src=x|javascript:/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.match(html, /&lt;img src=x onerror=alert\(2\)&gt;/);
    assert.match(html, /&lt;b&gt;Bad&lt;\/b&gt;/);
  });

  it('skips sending when pipeline order has no email', async () => {
    const result = await sendPipelineOrderConfirmation({ orderId: 'VYBE-NO-EMAIL', email: '' });
    assert.deepEqual(result, { success: false, skipped: true });
  });
});
