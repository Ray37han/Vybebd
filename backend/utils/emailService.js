import { sendEmail } from './emailVerification.js';

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@vybe.bd';
const CONFIRMATION_FROM =
  process.env.CONFIRMATION_FROM ||
  process.env.RESEND_FROM ||
  'VYBE Orders <confirmation@vybe.bd>';
const WHATSAPP_NUMBER = '8801410809138';
const WHATSAPP_DISPLAY = '+880 1410-809138';
const PAYMENT_NUMBER = '01410809138';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const safeImageUrl = (url) => {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
};

const formatBDT = (amount) =>
  `৳${Math.round(Number(amount || 0)).toLocaleString('en-BD')}`;

const formatOrderDate = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  return safeDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const normalizeOrderForEmail = (order = {}, kind = 'auto') => {
  const isPipeline =
    kind === 'pipeline' ||
    (kind === 'auto' && (Boolean(order.orderId) || Array.isArray(order.products)));

  if (isPipeline) {
    const sourceItems =
      Array.isArray(order.products) && order.products.length > 0
        ? order.products
        : [
            {
              name: order.productName || 'VYBE Print',
              quantity: order.quantity || 1,
              price: order.price || 0,
              image_url: order.productImageUrl || '',
            },
          ];

    const items = sourceItems.map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.price || 0);
      const lineTotal = unitPrice * qty;
      const metaParts = [item.size, item.tier, item.frame && item.frame !== 'No Frame' ? `${item.frame} Frame` : '']
        .map((v) => String(v || '').trim())
        .filter(Boolean);
      return {
        name: String(item.name || 'VYBE Print'),
        meta: metaParts.join(' · '),
        qty,
        unitPrice,
        lineTotal,
        imageUrl: safeImageUrl(item.uploadedImageUrl || item.image_url || ''),
      };
    });

    const rawSubtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const subtotal = Number.isFinite(Number(order.subtotal)) && Number(order.subtotal) > 0
      ? Number(order.subtotal)
      : rawSubtotal;
    const bundleDiscount = rawSubtotal > subtotal ? Math.round(rawSubtotal - subtotal) : 0;
    const deliveryCharge = Number.isFinite(Number(order.deliveryCharge))
      ? Number(order.deliveryCharge)
      : 0;
    const total = Number.isFinite(Number(order.total)) && Number(order.total) > 0
      ? Number(order.total)
      : subtotal + deliveryCharge;

    const paymentMethod = String(order.paymentMethod || 'Cash On Delivery');
    const transactionId = String(order.transactionId || '').trim();
    const isPendingBkash =
      (paymentMethod.toLowerCase() === 'bkash' || paymentMethod.toLowerCase() === 'nagad') &&
      !transactionId;

    return {
      orderNumber: String(order.orderId || order.orderNumber || 'VYBE'),
      customerName: String(order.customerName || 'Collector'),
      createdAt: order.createdAt,
      phone: String(order.phone || ''),
      address: String(order.address || ''),
      district: String(order.district || 'Dhaka'),
      paymentMethod,
      transactionId,
      isPendingBkash,
      isCustomOrder: Boolean(order.isCustomOrder || sourceItems.some((i) => i.isCustom)),
      items,
      rawSubtotal,
      subtotal,
      bundleDiscount,
      deliveryCharge,
      total,
      orderNotes: String(order.orderNotes || '').trim(),
    };
  }

  // Legacy authenticated Order model
  const sourceItems = Array.isArray(order.items) ? order.items : [];
  const items = sourceItems.map((item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Number(item.price || 0);
    const lineTotal = unitPrice * qty;
    const metaParts = [item.size, item.tier, item.frame && item.frame !== 'No Frame' ? `${item.frame} Frame` : '']
      .map((v) => String(v || '').trim())
      .filter(Boolean);
    const thumb =
      item.customization?.uploadedImageUrl ||
      item.image ||
      item.product?.images?.[0]?.urls?.thumbnail ||
      item.product?.images?.[0]?.url ||
      '';
    return {
      name: String(item.name || item.product?.name || 'VYBE Print'),
      meta: metaParts.join(' · '),
      qty,
      unitPrice,
      lineTotal,
      imageUrl: safeImageUrl(thumb),
    };
  });

  const rawSubtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const subtotal = Number.isFinite(Number(order.pricing?.subtotal))
    ? Number(order.pricing.subtotal)
    : rawSubtotal;
  const bundleDiscount = Number(order.pricing?.discount || 0) > 0
    ? Math.round(Number(order.pricing.discount))
    : (rawSubtotal > subtotal ? Math.round(rawSubtotal - subtotal) : 0);
  const deliveryCharge = Number(order.pricing?.shippingCost || 0);
  const total = Number.isFinite(Number(order.pricing?.total))
    ? Number(order.pricing.total)
    : Math.max(0, subtotal - (Number(order.pricing?.discount || 0))) + deliveryCharge;

  const methodMap = {
    cod: 'Cash On Delivery',
    bkash: 'bKash',
    nagad: 'Nagad',
    rocket: 'Rocket',
  };
  const paymentMethod = methodMap[String(order.paymentMethod || '').toLowerCase()] || String(order.paymentMethod || 'Cash On Delivery');
  const transactionId = String(order.paymentInfo?.transactionId || '').trim();
  const isPendingBkash =
    String(order.paymentMethod || '').toLowerCase() === 'bkash' &&
    order.paymentInfo?.status === 'pending';

  return {
    orderNumber: String(order.orderNumber || order.orderId || 'VYBE'),
    customerName: String(order.shippingAddress?.name || 'Collector'),
    createdAt: order.createdAt,
    phone: String(order.shippingAddress?.phone || ''),
    address: String(order.shippingAddress?.street || ''),
    district: String(order.shippingAddress?.city || 'Dhaka'),
    paymentMethod,
    transactionId,
    isPendingBkash,
    isCustomOrder: Boolean(order.hasCustomItems),
    items,
    rawSubtotal,
    subtotal,
    bundleDiscount,
    deliveryCharge,
    total,
    orderNotes: String(order.notes || '').trim(),
  };
};

const getEtaLabel = (district) =>
  String(district || '').trim().toLowerCase() === 'dhaka'
    ? '1–2 business days'
    : '2–4 business days';

const buildOrderConfirmationHtml = (normalized) => {
  const clientUrl = (process.env.CLIENT_URL || 'https://vybe.bd').replace(/\/+$/, '');
  const etaLabel = getEtaLabel(normalized.district);
  const orderDate = formatOrderDate(normalized.createdAt);
  const preheader = `Order ${normalized.orderNumber} confirmed · ${formatBDT(normalized.total)} · Est. delivery ${etaLabel} — VYBE Bangladesh`;
  const waText = encodeURIComponent(`Hi VYBE! Checking on my order ${normalized.orderNumber}.`);
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;
  const trackUrl = `${clientUrl}/my-orders`;

  const rowsHtml = normalized.items
    .map((item) => {
      const thumbCell = item.imageUrl
        ? `<td width="56" valign="top" style="padding:14px 12px 14px 0;border-bottom:1px solid #e5e5e4;">
             <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="48" height="64" style="display:block;width:48px;height:64px;object-fit:cover;border:1px solid #d4d4d0;background:#f5f5f4;" />
           </td>`
        : '';
      return `
        <tr>
          ${thumbCell}
          <td colspan="${item.imageUrl ? '1' : '2'}" valign="top" style="padding:14px 10px 14px 0;border-bottom:1px solid #e5e5e4;">
            <div style="font-size:14px;font-weight:700;color:#111111;line-height:1.35;">${escapeHtml(item.name)}</div>
            ${item.meta ? `<div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#6E6E6A;text-transform:uppercase;letter-spacing:0.5px;margin-top:4px;">${escapeHtml(item.meta)}</div>` : ''}
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#6E6E6A;margin-top:4px;">${formatBDT(item.unitPrice)} × ${item.qty}</div>
          </td>
          <td width="92" valign="top" align="right" style="padding:14px 0;border-bottom:1px solid #e5e5e4;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;font-weight:700;color:#111111;white-space:nowrap;">
            ${formatBDT(item.lineTotal)}
          </td>
        </tr>`;
    })
    .join('');

  const discountRow = normalized.bundleDiscount > 0
    ? `<tr>
         <td style="padding:6px 0;font-size:13px;color:#0E7A42;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">Bundle Offer</td>
         <td align="right" style="padding:6px 0;font-size:13px;font-weight:600;color:#0E7A42;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">-${formatBDT(normalized.bundleDiscount)}</td>
       </tr>`
    : '';

  const rawSubtotalRow = normalized.bundleDiscount > 0
    ? `<tr>
         <td style="padding:6px 0;font-size:13px;color:#6E6E6A;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">Items Subtotal</td>
         <td align="right" style="padding:6px 0;font-size:13px;color:#111111;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${formatBDT(normalized.rawSubtotal)}</td>
       </tr>`
    : '';

  const customBanner = normalized.isCustomOrder
    ? `<tr>
         <td style="padding:0 28px 20px;">
           <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #111111;border-left:4px solid #E10600;background:#faf9f7;">
             <tr>
               <td style="padding:14px 16px;">
                 <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#E10600;">CUSTOM STUDIO · QA REVIEW</div>
                 <div style="font-size:13px;color:#222222;line-height:1.5;margin-top:4px;">Your uploaded artwork will be reviewed for resolution and print framing quality within 24 hours before dispatch.</div>
               </td>
             </tr>
           </table>
         </td>
       </tr>`
    : '';

  const pendingPaymentNote = normalized.isPendingBkash
    ? `<div style="margin-top:10px;padding:10px 12px;border:1px solid #d97706;background:#fffbeb;font-size:12px;color:#92400e;line-height:1.45;">
         <strong>Payment Pending:</strong> Send ${formatBDT(normalized.total)} to <strong>${PAYMENT_NUMBER}</strong> via ${escapeHtml(normalized.paymentMethod)} and share your TrxID on WhatsApp.
       </div>`
    : '';

  const notesBlock = normalized.orderNotes
    ? `<div style="margin-top:8px;font-size:12px;color:#555555;"><strong>Note:</strong> ${escapeHtml(normalized.orderNotes)}</div>`
    : '';

  const stepCell = (num, label, active) => `
    <td width="25%" align="center" style="padding:12px 4px;border-bottom:2px solid ${active ? '#E10600' : '#e5e5e4'};background:${active ? '#fff8f7' : '#f5f5f4'};">
      <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1px;color:${active ? '#E10600' : '#8a8a86'};">${num}</div>
      <div style="font-size:11px;font-weight:${active ? '700' : '500'};color:${active ? '#111111' : '#6E6E6A'};margin-top:2px;">${label}</div>
    </td>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Order Confirmed — ${escapeHtml(normalized.orderNumber)}</title>
</head>
<body style="margin:0;padding:0;background-color:#ececea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ececea;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #111111;">

          <!-- Masthead -->
          <tr>
            <td style="background-color:#111111;padding:24px 28px;border-bottom:3px solid #E10600;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width:28px;height:28px;background-color:#E10600;color:#ffffff;font-weight:800;font-size:15px;text-align:center;line-height:28px;">V</td>
                        <td style="padding-left:10px;color:#ffffff;font-size:18px;font-weight:800;letter-spacing:2px;">VYBE</td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#a3a3a0;letter-spacing:1px;">${escapeHtml(orderDate)}</td>
                </tr>
              </table>
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#E10600;margin-top:20px;">ORDER CONFIRMED · ARCHIVAL RECEIPT</div>
              <h1 style="margin:8px 0 0;font-size:26px;font-weight:800;line-height:1.18;color:#ffffff;letter-spacing:-0.4px;">Thank you, ${escapeHtml(normalized.customerName)}.</h1>
              <div style="margin-top:12px;">
                <span style="display:inline-block;padding:5px 10px;border:1px solid #3f3f3c;background:#1a1a18;color:#f5f5f4;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;font-weight:700;letter-spacing:0.6px;">ORDER ID: ${escapeHtml(normalized.orderNumber)}</span>
              </div>
            </td>
          </tr>

          <!-- 4-Step Studio Progress Bar -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${stepCell('01', 'Confirmed', true)}
                  ${stepCell('02', 'Print & QA', false)}
                  ${stepCell('03', 'Dispatched', false)}
                  ${stepCell('04', 'Delivered', false)}
                </tr>
              </table>
            </td>
          </tr>

          <!-- Intro -->
          <tr>
            <td style="padding:26px 28px 18px;font-size:14px;line-height:1.65;color:#333333;">
              We've logged your order into our Dhaka print studio queue. Our dispatch team will call or message you on WhatsApp within 24 hours to confirm before shipping.
            </td>
          </tr>

          ${customBanner}

          <!-- Manifest Table -->
          <tr>
            <td style="padding:0 28px;">
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#111111;border-bottom:2px solid #111111;padding-bottom:8px;">
                ORDER MANIFEST · ${normalized.items.reduce((s, i) => s + i.qty, 0)} ITEM(S)
              </div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${rowsHtml}
              </table>
            </td>
          </tr>

          <!-- Totals Ledger -->
          <tr>
            <td style="padding:16px 28px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${rawSubtotalRow}
                ${discountRow}
                <tr>
                  <td style="padding:6px 0;font-size:13px;color:#6E6E6A;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">Subtotal</td>
                  <td align="right" style="padding:6px 0;font-size:13px;color:#111111;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${formatBDT(normalized.subtotal)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-size:13px;color:#6E6E6A;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">Delivery (${escapeHtml(normalized.district)})</td>
                  <td align="right" style="padding:6px 0;font-size:13px;color:#111111;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${formatBDT(normalized.deliveryCharge)}</td>
                </tr>
                <tr>
                  <td style="padding:14px 0 0;border-top:2px solid #111111;font-size:15px;font-weight:800;color:#111111;text-transform:uppercase;letter-spacing:0.6px;">Total Payable</td>
                  <td align="right" style="padding:14px 0 0;border-top:2px solid #111111;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;font-weight:800;color:#E10600;">${formatBDT(normalized.total)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Delivery & Payment Grid -->
          <tr>
            <td style="padding:0 28px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #d4d4d0;background:#f5f5f4;">
                <tr>
                  <td width="55%" valign="top" style="padding:16px 18px;border-right:1px solid #d4d4d0;">
                    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#E10600;margin-bottom:8px;">DELIVERY DETAILS</div>
                    <div style="font-size:13px;font-weight:700;color:#111111;">${escapeHtml(normalized.customerName)}</div>
                    <div style="font-size:13px;color:#444444;line-height:1.5;margin-top:3px;">${escapeHtml(normalized.address)}<br/>${escapeHtml(normalized.district)}, Bangladesh</div>
                    ${normalized.phone ? `<div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#111111;margin-top:6px;">${escapeHtml(normalized.phone)}</div>` : ''}
                    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#0E7A42;font-weight:700;margin-top:8px;">EST: ${escapeHtml(etaLabel)}</div>
                    ${notesBlock}
                  </td>
                  <td width="45%" valign="top" style="padding:16px 18px;">
                    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#E10600;margin-bottom:8px;">PAYMENT</div>
                    <div style="font-size:13px;font-weight:700;color:#111111;">${escapeHtml(normalized.paymentMethod)}</div>
                    ${normalized.transactionId
                      ? `<div style="display:inline-block;margin-top:6px;padding:4px 8px;border:1px solid #111111;background:#ffffff;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#111111;">TrxID: ${escapeHtml(normalized.transactionId)}</div>`
                      : `<div style="font-size:12px;color:#6E6E6A;margin-top:4px;">${normalized.isPendingBkash ? 'Verification pending' : 'Pay on delivery'}</div>`}
                    ${pendingPaymentNote}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Action Buttons -->
          <tr>
            <td style="padding:0 28px 30px;" align="center">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:4px 6px;">
                    <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:12px 24px;background-color:#E10600;color:#ffffff;text-decoration:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;border:1px solid #E10600;">TRACK MY ORDER →</a>
                  </td>
                  <td style="padding:4px 6px;">
                    <a href="${escapeHtml(waUrl)}" style="display:inline-block;padding:12px 22px;background-color:#ffffff;color:#111111;text-decoration:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;border:1px solid #111111;">WHATSAPP STUDIO</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f5f5f4;border-top:1px solid #111111;padding:20px 28px;text-align:center;">
              <div style="font-size:12px;color:#444444;line-height:1.6;">
                Questions? Reply directly to this email (<a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#111111;font-weight:700;text-decoration:underline;">${escapeHtml(SUPPORT_EMAIL)}</a>)<br/>
                WhatsApp: <a href="${escapeHtml(waUrl)}" style="color:#111111;text-decoration:none;font-weight:600;">${WHATSAPP_DISPLAY}</a> · Instagram: <a href="https://www.instagram.com/vybe.bd/" style="color:#111111;text-decoration:none;font-weight:600;">@vybe.bd</a>
              </div>
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#6E6E6A;letter-spacing:1px;text-transform:uppercase;margin-top:12px;">
                © ${new Date().getFullYear()} VYBE BANGLADESH · VYBE.BD · 300 GSM ARCHIVAL MATTE
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const buildOrderConfirmationText = (normalized) => {
  const clientUrl = (process.env.CLIENT_URL || 'https://vybe.bd').replace(/\/+$/, '');
  const etaLabel = getEtaLabel(normalized.district);
  const lines = [
    `VYBE BANGLADESH — ORDER CONFIRMED`,
    `Order ID: ${normalized.orderNumber}`,
    `Date: ${formatOrderDate(normalized.createdAt)}`,
    ``,
    `Hi ${normalized.customerName},`,
    `We've received your order and queued it at our Dhaka studio.`,
    ...(normalized.isCustomOrder
      ? [`Custom Studio QA: Your artwork will be reviewed for resolution within 24h before printing.`]
      : []),
    ``,
    `ORDER MANIFEST`,
    `--------------------------------`,
    ...normalized.items.map(
      (i) =>
        `${i.name}${i.meta ? ` (${i.meta})` : ''} — ${formatBDT(i.unitPrice)} x ${i.qty} = ${formatBDT(i.lineTotal)}`
    ),
    `--------------------------------`,
    ...(normalized.bundleDiscount > 0
      ? [
          `Items Subtotal: ${formatBDT(normalized.rawSubtotal)}`,
          `Bundle Offer: -${formatBDT(normalized.bundleDiscount)}`,
        ]
      : []),
    `Subtotal: ${formatBDT(normalized.subtotal)}`,
    `Delivery (${normalized.district}): ${formatBDT(normalized.deliveryCharge)}`,
    `Total Payable: ${formatBDT(normalized.total)}`,
    ``,
    `DELIVERY & PAYMENT`,
    `Address: ${normalized.address}, ${normalized.district}, Bangladesh`,
    ...(normalized.phone ? [`Phone: ${normalized.phone}`] : []),
    `Est. Delivery: ${etaLabel}`,
    `Payment: ${normalized.paymentMethod}${normalized.transactionId ? ` (TrxID: ${normalized.transactionId})` : ''}`,
    ...(normalized.orderNotes ? [`Notes: ${normalized.orderNotes}`] : []),
    ``,
    `Track your order: ${clientUrl}/my-orders`,
    `Support: ${SUPPORT_EMAIL} | WhatsApp: ${WHATSAPP_DISPLAY}`,
  ];
  return lines.join('\n');
};

const buildOrderConfirmationEmail = (order, kind = 'auto') => {
  const normalized = normalizeOrderForEmail(order, kind);
  return {
    subject: `Order Confirmed — ${normalized.orderNumber} | VYBE`,
    html: buildOrderConfirmationHtml(normalized),
    text: buildOrderConfirmationText(normalized),
  };
};

// Legacy alias kept for compatibility
const getOrderConfirmationEmail = (order) => buildOrderConfirmationEmail(order, 'order').html;

const getOrderStatusUpdateEmail = (order, statusUpdate) => {
  const statusMessages = {
    processing: 'Your order is being processed',
    printing: 'Your customized poster is being printed',
    shipped: 'Your order has been shipped',
    delivered: 'Your order has been delivered',
    cancelled: 'Your order has been cancelled',
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #ffffff; padding: 30px; border: 1px solid #eee; }
    .status-box { background: #f0f9ff; border-left: 4px solid #0ea5e9; padding: 20px; margin: 20px 0; border-radius: 4px; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">📦 Order Status Update</h1>
      <p style="margin: 10px 0 0 0;">Order #${order.orderNumber}</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${order.shippingAddress?.name}</strong>,</p>
      
      <div class="status-box">
        <h2 style="margin: 0 0 10px 0; color: #0284c7;">
          ${statusMessages[statusUpdate.status] || 'Order status updated'}
        </h2>
        ${statusUpdate.note ? `<p style="margin: 0;">${statusUpdate.note}</p>` : ''}
      </div>
      
      ${statusUpdate.trackingNumber ? `
        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0;"><strong>📍 Tracking Number:</strong> ${statusUpdate.trackingNumber}</p>
        </div>
      ` : ''}
      
      <p><strong>Current Status:</strong> ${statusUpdate.status.charAt(0).toUpperCase() + statusUpdate.status.slice(1)}</p>
      <p><strong>Updated:</strong> ${new Date().toLocaleDateString('en-GB', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })}</p>
      
      <div style="text-align: center;">
        <a href="${process.env.CLIENT_URL || 'https://vybe.bd'}/my-orders" class="button">View Order Details</a>
      </div>
      
      <p>Thank you for your patience!</p>
    </div>
    
    <div class="footer">
      <p><strong>VYBE - Customizable Posters</strong></p>
      <p>Questions? Contact us anytime!</p>
    </div>
  </div>
</body>
</html>
  `;
};

// Send email wrapper function
const sendEmailWrapper = async (to, subject, html, options = {}) => {
  try {
    const result = await sendEmail({
      from: options.from || CONFIRMATION_FROM,
      replyTo: options.replyTo || SUPPORT_EMAIL,
      to,
      subject,
      html,
      ...(options.text ? { text: options.text } : {}),
    });
    
    if (result.success) {
      console.log('✅ Email sent:', result.messageId);
      return { success: true, messageId: result.messageId };
    } else {
      console.error('❌ Email sending failed:', result.error);
      return { success: false, error: result.error };
    }
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Main notification functions
const sendOrderConfirmation = async (order, userEmail) => {
  const { subject, html, text } = buildOrderConfirmationEmail(order, 'order');
  return sendEmailWrapper(userEmail, subject, html, {
    from: CONFIRMATION_FROM,
    replyTo: SUPPORT_EMAIL,
    text,
  });
};

const sendOrderStatusUpdate = async (order, userEmail, statusUpdate) => {
  const subject = `Order Update - ${order.orderNumber}`;
  const html = getOrderStatusUpdateEmail(order, statusUpdate);
  return sendEmailWrapper(userEmail, subject, html);
};

const getCustomOrderRejectionEmail = (user, order, rejectionReason) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #ffffff; padding: 30px; border: 1px solid #eee; }
    .rejection-box { background: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0; border-radius: 4px; }
    .info-box { background: #f0f9ff; border-left: 4px solid #0284c7; padding: 20px; margin: 20px 0; border-radius: 4px; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    ul { margin: 10px 0; padding-left: 20px; }
    li { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">⚠️ Custom Order Requires Revision</h1>
      <p style="margin: 10px 0 0 0;">Order #${order.orderNumber}</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${user.name || 'valued customer'}</strong>,</p>
      
      <p>Thank you for your custom poster order. Unfortunately, we're unable to proceed with your order as submitted due to quality requirements.</p>
      
      <div class="rejection-box">
        <h2 style="margin: 0 0 10px 0; color: #991b1b;">❌ Reason for Rejection:</h2>
        <p style="margin: 0; font-size: 16px;"><strong>${rejectionReason}</strong></p>
      </div>
      
      <div class="info-box">
        <h3 style="margin: 0 0 10px 0; color: #0284c7;">📋 Order Details:</h3>
        <p style="margin: 5px 0;"><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p style="margin: 5px 0;"><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-GB', { 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric' 
        })}</p>
        <p style="margin: 5px 0;"><strong>Total Amount:</strong> ৳${order.pricing?.total || 0}</p>
      </div>
      
      <h3>What Happens Next?</h3>
      <ul>
        <li><strong>No charges applied:</strong> Your payment has not been processed and no money has been deducted.</li>
        <li><strong>Resubmit your order:</strong> You can create a new custom order with the corrected requirements.</li>
        <li><strong>Contact support:</strong> If you have questions, our team is here to help!</li>
      </ul>
      
      <h3>Tips for Resubmission:</h3>
      <ul>
        <li>Ensure your image has <strong>at least 300 DPI</strong> resolution for the selected poster size</li>
        <li>Upload high-quality images (minimum 2000x2000 pixels recommended)</li>
        <li>Avoid heavily compressed or low-resolution images from social media</li>
        <li>Check that your text is clearly readable and properly positioned</li>
        <li>Review all customization details before submitting</li>
      </ul>
      
      <div style="text-align: center;">
        <a href="${process.env.CLIENT_URL || 'https://vybe.bd'}/customize" class="button">Create New Custom Order</a>
      </div>
      
      <p>We apologize for any inconvenience and look forward to helping you create the perfect custom poster!</p>
      
      <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
      
      <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0;"><strong>📧 Support Email:</strong> ${escapeHtml(SUPPORT_EMAIL)}</p>
        <p style="margin: 5px 0 0 0;"><strong>📱 WhatsApp:</strong> +880 1410-809138</p>
      </div>
    </div>
    
    <div class="footer">
      <p><strong>VYBE - Customizable Posters</strong></p>
      <p>Quality prints, every time!</p>
      <p style="color: #999; margin-top: 10px;">This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `;
};

// Send custom order rejection email
const sendCustomOrderRejectionEmail = async (user, order, rejectionReason) => {
  const subject = `Custom Order Revision Required - ${order.orderNumber}`;
  const html = getCustomOrderRejectionEmail(user, order, rejectionReason);
  return sendEmailWrapper(user.email, subject, html);
};

// Pipeline (QuickCheckout) order confirmation email
const sendPipelineOrderConfirmation = async (order) => {
  const recipient = String(order?.email || '').trim();
  if (!recipient) {
    return { success: false, skipped: true };
  }
  const { subject, html, text } = buildOrderConfirmationEmail(order, 'pipeline');
  return sendEmailWrapper(recipient, subject, html, {
    from: CONFIRMATION_FROM,
    replyTo: SUPPORT_EMAIL,
    text,
  });
};

export {
  buildOrderConfirmationEmail,
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  sendEmailWrapper as sendEmail,
  sendCustomOrderRejectionEmail,
  sendPipelineOrderConfirmation,
};
