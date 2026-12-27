import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

process.env.RESEND_API_KEY = process.env.RESEND_API_KEY || 're_test_dummy';

const {
  buildOrderConfirmationEmail,
  sendPipelineOrderConfirmation,
  sendPipelineStatusUpdate,
  sendEmail,
} = await import('../utils/emailService.js');
const {
  renderOrderStatusUpdate3D,
  renderCustomOrderRevision3D,
  renderVerificationCode3D,
  renderSecurityAlert3D,
} = await import('../utils/emailTemplates3D.js');

const LEGACY_BAD = /vybebd\.store|support@vybe\.com|01747809138|#667eea/;

describe('VYBE 3D Resend email templates', () => {
  it('renders 3D order confirmation for PipelineOrder with framed thumbnail, bundle discount, and WhatsApp link', () => {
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
    assert.match(html, /border:4px solid #141417/);
    assert.match(html, /1–2 business days/);
    assert.match(html, /TRX998877/);
    assert.match(html, /support@vybe\.bd/);
    assert.match(html, /wa\.me\/8801410809138/);
    assert.doesNotMatch(html, LEGACY_BAD);
    assert.match(text, /Total Payable: ৳1,477/);
  });

  it('normalizes legacy authenticated Order shape to the 3D receipt', () => {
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
    assert.doesNotMatch(html, LEGACY_BAD);
    assert.match(text, /Custom Studio QA/);
  });

  it('renders 3D order status updates (shipped with tracking ticket & delivered)', () => {
    const shipped = renderOrderStatusUpdate3D(
      { orderNumber: 'VYBE-9001', customerName: 'Sadia' },
      { status: 'shipped', trackingNumber: 'STF-445566', note: 'Picked up by Steadfast.' }
    );
    assert.match(shipped.subject, /Dispatched/);
    assert.match(shipped.html, /STF-445566/);
    assert.match(shipped.html, /#1D4ED8/);
    assert.doesNotMatch(shipped.html, LEGACY_BAD);

    const delivered = renderOrderStatusUpdate3D(
      { orderNumber: 'VYBE-9001', customerName: 'Sadia' },
      { status: 'delivered' }
    );
    assert.match(delivered.subject, /Delivered/);
    assert.match(delivered.html, /#0E7A42/);
  });

  it('renders 3D custom order revision email with escaped reason & 300 DPI tips', () => {
    const rev = renderCustomOrderRevision3D(
      { name: '<b>Rafi</b>' },
      { orderNumber: 'VYBE-C12' },
      'Low res <script>x</script>'
    );
    assert.match(rev.html, /300 DPI/);
    assert.doesNotMatch(rev.html, /<script>/);
    assert.match(rev.html, /&lt;script&gt;x&lt;\/script&gt;/);
    assert.doesNotMatch(rev.html, LEGACY_BAD);
  });

  it('renders 3D keycap OTP verification email with 6 individual digits', () => {
    const otp = renderVerificationCode3D({
      name: '<script>n</script>',
      code: '482910',
      expiresMinutes: 10,
    });
    assert.equal(otp.subject, '482910 is your VYBE verification code');
    for (const digit of ['4', '8', '2', '9', '1', '0']) {
      assert.match(otp.html, new RegExp(`>${digit}</td>`));
    }
    assert.doesNotMatch(otp.html, /<script>/);
    assert.doesNotMatch(otp.html, LEGACY_BAD);
  });

  it('renders 3D security alerts (normal & suspicious)', () => {
    const normal = renderSecurityAlert3D({
      name: 'Tanvir',
      suspicious: false,
      device: 'MacBook Pro',
      browser: 'Safari',
      os: 'macOS',
      ip: '103.136.1.1',
      method: 'Email Verification Code',
    });
    assert.match(normal.subject, /New Login/);
    assert.match(normal.html, /MacBook Pro/);
    assert.doesNotMatch(normal.html, LEGACY_BAD);

    const alert = renderSecurityAlert3D({
      name: 'Tanvir',
      suspicious: true,
      reason: 'Too many failed attempts',
      ip: '1.2.3.4',
    });
    assert.match(alert.subject, /Blocked/);
    assert.match(alert.html, /Too many failed attempts/);
    assert.doesNotMatch(alert.html, LEGACY_BAD);
  });

  it('escapes XSS payloads and strips non-https image URLs', () => {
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
  });

  it('skips sending when pipeline order has no email', async () => {
    const result = await sendPipelineOrderConfirmation({ orderId: 'VYBE-NO-EMAIL', email: '' });
    assert.deepEqual(result, { success: false, skipped: true });
  });

  it('renders 3D status update for PipelineOrder shape with courier, trackingId, and Confirmed status', () => {
    const shipped = renderOrderStatusUpdate3D(
      {
        orderId: 'VYBE-20261227-0100',
        customerName: 'Karim',
        trackingId: 'STF-998811',
        courier: 'Steadfast',
      },
      { status: 'Shipped', note: 'Dispatched via Steadfast' }
    );
    assert.match(shipped.subject, /Dispatched/);
    assert.match(shipped.html, /COURIER TRACKING TICKET · STEADFAST/);
    assert.match(shipped.html, /STF-998811/);
    assert.match(shipped.text, /Courier: Steadfast/);
    assert.match(shipped.text, /Tracking Number: STF-998811/);

    const confirmed = renderOrderStatusUpdate3D(
      { orderId: 'VYBE-20261227-0101', customerName: 'Karim' },
      { status: 'Confirmed' }
    );
    assert.match(confirmed.subject, /Order Confirmed/);
    assert.match(confirmed.html, /Your order is confirmed\./);
  });

  it('skips pipeline status update when order has no email', async () => {
    const result = await sendPipelineStatusUpdate(
      { orderId: 'VYBE-1', email: '' },
      { status: 'Shipped' }
    );
    assert.deepEqual(result, { success: false, skipped: true });
  });

  it('exports sendEmail wrapper accepting both positional and object args', () => {
    assert.equal(typeof sendEmail, 'function');
  });
});
