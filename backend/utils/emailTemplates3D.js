/**
 * VYBE 3D Gallery Email Design System (Pure ESM — zero external deps)
 *
 * Tactile 3D-beveled cards, embossed V monogram cube, floating framed poster
 * thumbnails, 3D OTP keycaps, and push-button CTAs. Built with table layout,
 * inline styles, and solid bgcolor fallbacks for Gmail, Apple Mail, Outlook,
 * and mobile clients.
 */

const DEFAULT_SUPPORT_EMAIL = 'support@vybe.bd';
const DEFAULT_CLIENT_URL = 'https://vybe.bd';
const WHATSAPP_NUMBER = '8801410809138';
const WHATSAPP_DISPLAY = '+880 1410-809138';
const PAYMENT_NUMBER = '01410809138';

const getSupportEmail = () => process.env.SUPPORT_EMAIL || DEFAULT_SUPPORT_EMAIL;
const getClientUrl = () => (process.env.CLIENT_URL || DEFAULT_CLIENT_URL).replace(/\/+$/, '');

export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const safeImageUrl = (url) => {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
};

export const formatBDT = (amount) =>
  `৳${Math.round(Number(amount || 0)).toLocaleString('en-BD')}`;

export const formatOrderDate = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
  return safeDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const getEtaLabel = (district) =>
  String(district || '').trim().toLowerCase() === 'dhaka'
    ? '1–2 business days'
    : '2–4 business days';

const buildWhatsAppUrl = (text) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export const render3DButton = ({ href, label, variant = 'primary', accentColor = '#E10600', accentDark = '#8A0300' }) => {
  const isPrimary = variant === 'primary';
  const style = isPrimary
    ? `display:inline-block;padding:13px 26px;background-color:${accentColor};background-image:linear-gradient(180deg, ${accentColor} 0%, ${accentDark} 100%);color:#FFFFFF;text-decoration:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;border:1px solid ${accentDark};border-bottom:4px solid #4A0200;border-radius:10px;box-shadow:0 10px 24px rgba(225,6,0,0.32),inset 0 1px 0 rgba(255,255,255,0.28);`
    : 'display:inline-block;padding:13px 22px;background-color:#FFFFFF;background-image:linear-gradient(180deg,#FFFFFF 0%,#EEEEE9 100%);color:#111116;text-decoration:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;border:1px solid #18181B;border-bottom:4px solid #18181B;border-radius:10px;box-shadow:0 6px 14px rgba(0,0,0,0.10),inset 0 1px 0 rgba(255,255,255,0.9);';

  return `<a href="${escapeHtml(href)}" style="${style}">${escapeHtml(label)}</a>`;
};

const render3DProgressBar = (activeIndex = 0, accentColor = '#E10600') => {
  const steps = [
    { num: '01', label: 'Confirmed' },
    { num: '02', label: 'Print & QA' },
    { num: '03', label: 'Dispatched' },
    { num: '04', label: 'Delivered' },
  ];

  const cells = steps
    .map((step, idx) => {
      const isDone = idx < activeIndex;
      const isActive = idx === activeIndex;
      const bg = isActive
        ? 'background-color:#FFFFFF;background-image:linear-gradient(180deg,#FFFFFF 0%,#F9F9F6 100%);'
        : isDone
        ? 'background-color:#F0FDF4;background-image:linear-gradient(180deg,#F0FDF4 0%,#E2FBE8 100%);'
        : 'background-color:#F2F2EE;';
      const border = isActive
        ? `border:1px solid ${accentColor};border-bottom:3px solid ${accentColor};box-shadow:0 6px 14px rgba(0,0,0,0.10);`
        : isDone
        ? 'border:1px solid #86EFAC;border-bottom:3px solid #0E7A42;'
        : 'border:1px solid #E2E2DC;border-bottom:2px solid #D4D4CC;';
      const numColor = isActive ? accentColor : isDone ? '#0E7A42' : '#94948E';
      const labelColor = isActive ? '#111116' : isDone ? '#0E7A42' : '#7A7A75';
      const displayNum = isDone ? '✓' : step.num;

      return `
        <td width="25%" valign="top" style="padding:0 3px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${bg}${border}border-radius:10px;">
            <tr>
              <td align="center" style="padding:10px 4px;">
                <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:800;letter-spacing:0.6px;color:${numColor};">${displayNum}</div>
                <div style="font-size:10px;font-weight:${isActive || isDone ? '700' : '500'};color:${labelColor};margin-top:2px;letter-spacing:0.2px;">${step.label}</div>
              </td>
            </tr>
          </table>
        </td>`;
    })
    .join('');

  return `
    <tr>
      <td style="padding:20px 22px 4px;background-color:#F7F7F4;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>${cells}</tr>
        </table>
      </td>
    </tr>`;
};

export const render3DEmailShell = ({
  title,
  preheader,
  eyebrow,
  headline,
  badgeText,
  dateLabel,
  accentColor = '#E10600',
  accentDark = '#9B0400',
  heroExtraHtml = '',
  progressStep = null,
  bodyHtml,
  footerNote = '',
}) => {
  const supportEmail = getSupportEmail();
  const waUrl = buildWhatsAppUrl(`Hi VYBE! I need help with ${badgeText || 'my order'}.`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0B0B0F;background-image:radial-gradient(circle at 50% 0%,#24242D 0%,#0B0B0F 72%);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111116;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0B0B0F;background-image:radial-gradient(circle at 50% 0%,#24242D 0%,#0B0B0F 72%);padding:32px 12px 40px;">
    <tr>
      <td align="center">
        <!-- Floating 3D Gallery Card -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #2A2A32;box-shadow:0 32px 64px rgba(0,0,0,0.58),0 12px 24px rgba(0,0,0,0.38),0 0 0 1px rgba(255,255,255,0.08);">

          <!-- 3D Studio Masthead -->
          <tr>
            <td style="background-color:#111116;background-image:linear-gradient(145deg,#23232C 0%,#111116 55%,#09090D 100%);padding:26px 28px 28px;border-bottom:4px solid ${accentColor};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width:36px;height:36px;background-color:#E10600;background-image:linear-gradient(145deg,#FF3B30 0%,#E10600 55%,#9B0400 100%);border-radius:9px;border-bottom:3px solid #660200;box-shadow:0 8px 20px rgba(225,6,0,0.48),inset 0 1px 0 rgba(255,255,255,0.38);color:#FFFFFF;font-weight:900;font-size:18px;text-align:center;line-height:34px;">V</td>
                        <td style="padding-left:12px;">
                          <div style="color:#FFFFFF;font-size:18px;font-weight:800;letter-spacing:3px;line-height:1;">VYBE</div>
                          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:9px;color:#9A9AA3;letter-spacing:1.8px;text-transform:uppercase;margin-top:3px;">ARCHIVAL STUDIO · BD</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#A1A1AA;letter-spacing:0.8px;">${escapeHtml(dateLabel || '')}</td>
                </tr>
              </table>

              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${accentColor};margin-top:24px;">${escapeHtml(eyebrow)}</div>
              <h1 style="margin:8px 0 0;font-size:28px;font-weight:800;line-height:1.16;color:#FFFFFF;letter-spacing:-0.5px;">${escapeHtml(headline)}</h1>

              ${badgeText ? `
              <div style="margin-top:14px;">
                <span style="display:inline-block;padding:6px 12px;background-color:#1E1E26;background-image:linear-gradient(180deg,#282833 0%,#17171E 100%);border:1px solid #3C3C47;border-bottom:3px solid #09090D;border-radius:8px;box-shadow:0 6px 14px rgba(0,0,0,0.4),inset 0 1px 0 rgba(255,255,255,0.14);color:#F5F5F2;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:0.8px;">${escapeHtml(badgeText)}</span>
              </div>` : ''}
              ${heroExtraHtml}
            </td>
          </tr>

          ${progressStep !== null ? render3DProgressBar(progressStep, accentColor) : ''}

          <!-- Body Canvas -->
          <tr>
            <td style="background-color:#F7F7F4;padding:24px 28px 28px;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer Pedestal -->
          <tr>
            <td style="background-color:#111116;background-image:linear-gradient(180deg,#181820 0%,#0E0E12 100%);border-top:2px solid #2A2A33;padding:22px 28px;text-align:center;">
              ${footerNote ? `<div style="font-size:12px;color:#D4D4D8;margin-bottom:10px;line-height:1.5;">${footerNote}</div>` : ''}
              <div style="font-size:12px;color:#A1A1AA;line-height:1.7;">
                Reply directly to <a href="mailto:${escapeHtml(supportEmail)}" style="color:#FFFFFF;font-weight:700;text-decoration:underline;">${escapeHtml(supportEmail)}</a><br/>
                WhatsApp: <a href="${escapeHtml(waUrl)}" style="color:#FFFFFF;text-decoration:none;font-weight:600;">${WHATSAPP_DISPLAY}</a> &nbsp;·&nbsp; Instagram: <a href="https://www.instagram.com/vybe.bd/" style="color:#FFFFFF;text-decoration:none;font-weight:600;">@vybe.bd</a>
              </div>
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:9px;color:#71717A;letter-spacing:1.5px;text-transform:uppercase;margin-top:14px;">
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

const renderElevatedCard = (innerHtml, extraStyle = '') => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:1px solid #DCDCD6;border-bottom:4px solid #C8C8C0;border-radius:12px;box-shadow:0 12px 26px rgba(0,0,0,0.08),inset 0 1px 0 #FFFFFF;${extraStyle}">
    <tr><td style="padding:18px 20px;">${innerHtml}</td></tr>
  </table>`;

/**
 * 1. 3D Order Confirmation Receipt (Pipeline + Legacy Order)
 */
export const renderOrderConfirmation3D = (normalized) => {
  const clientUrl = getClientUrl();
  const supportEmail = getSupportEmail();
  const etaLabel = getEtaLabel(normalized.district);
  const orderDate = formatOrderDate(normalized.createdAt);
  const totalQty = normalized.items.reduce((s, i) => s + i.qty, 0);
  const waUrl = buildWhatsAppUrl(`Hi VYBE! Checking on my order ${normalized.orderNumber}.`);
  const trackUrl = `${clientUrl}/my-orders`;

  const rowsHtml = normalized.items
    .map((item, idx) => {
      const isLast = idx === normalized.items.length - 1;
      const borderBottom = isLast ? '' : 'border-bottom:1px solid #ECECE6;';
      const thumbCell = item.imageUrl
        ? `<td width="68" valign="top" style="padding:12px 12px 12px 0;${borderBottom}">
             <table role="presentation" cellpadding="0" cellspacing="0" style="border:4px solid #141417;background:#FFFFFF;box-shadow:4px 8px 18px rgba(0,0,0,0.28);border-radius:2px;">
               <tr><td style="padding:2px;background:#FFFFFF;">
                 <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" width="48" height="64" style="display:block;width:48px;height:64px;object-fit:cover;background:#F5F5F4;" />
               </td></tr>
             </table>
           </td>`
        : '';
      return `
        <tr>
          ${thumbCell}
          <td colspan="${item.imageUrl ? '1' : '2'}" valign="middle" style="padding:12px 10px 12px 0;${borderBottom}">
            <div style="font-size:14px;font-weight:700;color:#111116;line-height:1.3;">${escapeHtml(item.name)}</div>
            ${item.meta ? `<div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#6E6E6A;text-transform:uppercase;letter-spacing:0.6px;margin-top:4px;">${escapeHtml(item.meta)}</div>` : ''}
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#52525B;margin-top:4px;">${formatBDT(item.unitPrice)} × ${item.qty}</div>
          </td>
          <td width="92" valign="middle" align="right" style="padding:12px 0;${borderBottom}font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;font-weight:800;color:#111116;white-space:nowrap;">
            ${formatBDT(item.lineTotal)}
          </td>
        </tr>`;
    })
    .join('');

  const customBanner = normalized.isCustomOrder
    ? `<div style="margin-bottom:18px;">
         ${renderElevatedCard(`
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#E10600;">CUSTOM STUDIO · QA REVIEW</div>
           <div style="font-size:13px;color:#27272A;line-height:1.55;margin-top:4px;">Your uploaded artwork will be inspected for print resolution and framing alignment within 24 hours before production.</div>
         `, 'border-left:4px solid #E10600;background-color:#FFFDFB;')}
       </div>`
    : '';

  const pendingPaymentNote = normalized.isPendingBkash
    ? `<div style="margin-top:10px;padding:10px 12px;border:1px solid #D97706;border-bottom:3px solid #B45309;border-radius:8px;background:#FFFBEB;font-size:12px;color:#92400E;line-height:1.45;">
         <strong>Payment Pending:</strong> Send ${formatBDT(normalized.total)} to <strong>${PAYMENT_NUMBER}</strong> via ${escapeHtml(normalized.paymentMethod)} and reply with your TrxID.
       </div>`
    : '';

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#3F3F46;">
      Your print order is locked into our Dhaka studio queue. Dispatch will confirm via phone or WhatsApp within 24 hours before shipping.
    </p>
    ${customBanner}

    <!-- 3D Manifest Card -->
    <div style="margin-bottom:18px;">
      ${renderElevatedCard(`
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#111116;border-bottom:2px solid #111116;padding-bottom:8px;margin-bottom:4px;">
          ORDER MANIFEST · ${totalQty} ITEM(S)
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${rowsHtml}
        </table>
      `)}
    </div>

    <!-- 3D Totals Ledger -->
    <div style="margin-bottom:18px;">
      ${renderElevatedCard(`
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${normalized.bundleDiscount > 0 ? `
          <tr>
            <td style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#6E6E6A;">Items Subtotal</td>
            <td align="right" style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#111116;">${formatBDT(normalized.rawSubtotal)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#0E7A42;font-weight:700;">Bundle Offer</td>
            <td align="right" style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#0E7A42;font-weight:700;">-${formatBDT(normalized.bundleDiscount)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#6E6E6A;">Subtotal</td>
            <td align="right" style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#111116;">${formatBDT(normalized.subtotal)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#6E6E6A;">Delivery (${escapeHtml(normalized.district)})</td>
            <td align="right" style="padding:5px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#111116;">${formatBDT(normalized.deliveryCharge)}</td>
          </tr>
          <tr>
            <td style="padding:12px 0 0;border-top:2px solid #111116;font-size:14px;font-weight:800;color:#111116;text-transform:uppercase;letter-spacing:0.6px;">Total Payable</td>
            <td align="right" style="padding:12px 0 0;border-top:2px solid #111116;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:22px;font-weight:800;color:#E10600;">${formatBDT(normalized.total)}</td>
          </tr>
        </table>
      `, 'border-bottom:4px solid #111116;')}
    </div>

    <!-- 3D Twin Info Cards -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr>
        <td width="54%" valign="top" style="padding-right:6px;">
          ${renderElevatedCard(`
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#E10600;margin-bottom:6px;">DELIVERY DETAILS</div>
            <div style="font-size:13px;font-weight:700;color:#111116;">${escapeHtml(normalized.customerName)}</div>
            <div style="font-size:12px;color:#44444A;line-height:1.5;margin-top:3px;">${escapeHtml(normalized.address)}<br/>${escapeHtml(normalized.district)}, Bangladesh</div>
            ${normalized.phone ? `<div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;color:#111116;margin-top:6px;">${escapeHtml(normalized.phone)}</div>` : ''}
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;color:#0E7A42;font-weight:800;letter-spacing:0.5px;margin-top:8px;">EST: ${escapeHtml(etaLabel)}</div>
            ${normalized.orderNotes ? `<div style="font-size:11px;color:#52525B;margin-top:6px;"><strong>Note:</strong> ${escapeHtml(normalized.orderNotes)}</div>` : ''}
          `)}
        </td>
        <td width="46%" valign="top" style="padding-left:6px;">
          ${renderElevatedCard(`
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#E10600;margin-bottom:6px;">PAYMENT</div>
            <div style="font-size:13px;font-weight:700;color:#111116;">${escapeHtml(normalized.paymentMethod)}</div>
            ${normalized.transactionId
              ? `<div style="display:inline-block;margin-top:8px;padding:4px 8px;border:1px solid #111116;border-bottom:2px solid #111116;border-radius:6px;background:#F7F7F4;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;color:#111116;">TrxID: ${escapeHtml(normalized.transactionId)}</div>`
              : `<div style="font-size:12px;color:#6E6E6A;margin-top:4px;">${normalized.isPendingBkash ? 'Verification pending' : 'Pay on delivery'}</div>`}
            ${pendingPaymentNote}
          `)}
        </td>
      </tr>
    </table>

    <!-- Dual 3D Tactile CTAs -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:4px 6px;">${render3DButton({ href: trackUrl, label: 'TRACK MY ORDER →', variant: 'primary' })}</td>
              <td style="padding:4px 6px;">${render3DButton({ href: waUrl, label: 'WHATSAPP STUDIO', variant: 'secondary' })}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;

  const html = render3DEmailShell({
    title: `Order Confirmed — ${normalized.orderNumber}`,
    preheader: `Order ${normalized.orderNumber} confirmed · ${formatBDT(normalized.total)} · Est. delivery ${etaLabel} — VYBE Bangladesh`,
    eyebrow: 'ORDER CONFIRMED · ARCHIVAL RECEIPT',
    headline: `Thank you, ${normalized.customerName}.`,
    badgeText: `ORDER ID: ${normalized.orderNumber}`,
    dateLabel: orderDate,
    accentColor: '#E10600',
    accentDark: '#9B0400',
    progressStep: 0,
    bodyHtml,
  });

  const text = [
    `VYBE BANGLADESH — ORDER CONFIRMED`,
    `Order ID: ${normalized.orderNumber}`,
    `Date: ${orderDate}`,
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
    `Track your order: ${trackUrl}`,
    `Support: ${supportEmail} | WhatsApp: ${WHATSAPP_DISPLAY}`,
  ].join('\n');

  return {
    subject: `Order Confirmed — ${normalized.orderNumber} | VYBE`,
    html,
    text,
  };
};

/**
 * 2. 3D Order Status Update (Processing / Printing / Shipped / Delivered / Cancelled)
 */
export const renderOrderStatusUpdate3D = (order = {}, statusUpdate = {}) => {
  const clientUrl = getClientUrl();
  const supportEmail = getSupportEmail();
  const orderNumber = String(order.orderNumber || order.orderId || 'VYBE');
  const customerName = String(order.shippingAddress?.name || order.customerName || 'Collector');
  const rawStatus = String(statusUpdate.status || 'processing').toLowerCase();

  const statusMeta = {
    pending:    { label: 'Order Received', headline: 'Your order is queued.', step: 0, accent: '#E10600', dark: '#9B0400' },
    confirmed:  { label: 'Order Confirmed', headline: 'Your order is confirmed.', step: 0, accent: '#E10600', dark: '#9B0400' },
    processing: { label: 'In Production', headline: 'Your order is in production.', step: 1, accent: '#E10600', dark: '#9B0400' },
    printing:   { label: 'Printing Now', headline: 'Your archival print is rolling.', step: 1, accent: '#E10600', dark: '#9B0400' },
    shipped:    { label: 'Dispatched', headline: 'Your order is on the way.', step: 2, accent: '#1D4ED8', dark: '#1E3A8A' },
    delivered:  { label: 'Delivered', headline: 'Your VYBE print has arrived.', step: 3, accent: '#0E7A42', dark: '#065F46' },
    cancelled:  { label: 'Cancelled', headline: 'Your order was cancelled.', step: null, accent: '#B91C1C', dark: '#7F1D1D' },
    rejected:   { label: 'Revision Needed', headline: 'Your order needs revision.', step: null, accent: '#B91C1C', dark: '#7F1D1D' },
  };
  const meta = statusMeta[rawStatus] || statusMeta.processing;
  const trackingNumber = String(statusUpdate.trackingNumber || order.trackingNumber || order.trackingId || '').trim();
  const courierName = String(statusUpdate.courier || order.courier || '').trim();
  const note = String(statusUpdate.note || '').trim();
  const trackUrl = `${clientUrl}/my-orders`;
  const waUrl = buildWhatsAppUrl(`Hi VYBE! Checking status of order ${orderNumber}.`);

  const trackingTicket = trackingNumber
    ? `<div style="margin-bottom:18px;">
         ${renderElevatedCard(`
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${meta.accent};">COURIER TRACKING TICKET${courierName ? ` · ${escapeHtml(courierName.toUpperCase())}` : ''}</div>
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;font-weight:800;color:#111116;letter-spacing:1px;margin-top:6px;">${escapeHtml(trackingNumber)}</div>
           <div style="font-size:12px;color:#52525B;margin-top:4px;">Keep this tracking ID handy when your courier reaches out.</div>
         `, `border-left:4px solid ${meta.accent};`)}
       </div>`
    : '';

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#3F3F46;">
      Hi <strong>${escapeHtml(customerName)}</strong>, here is the latest studio update for your order.
    </p>

    <div style="margin-bottom:18px;">
      ${renderElevatedCard(`
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${meta.accent};">CURRENT STATUS</div>
        <div style="font-size:20px;font-weight:800;color:#111116;margin-top:4px;">${escapeHtml(meta.label)}</div>
        ${note ? `<p style="margin:8px 0 0;font-size:13px;color:#3F3F46;line-height:1.55;">${escapeHtml(note)}</p>` : ''}
      `)}
    </div>

    ${trackingTicket}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:4px 6px;">${render3DButton({ href: trackUrl, label: 'VIEW ORDER STATUS →', variant: 'primary', accentColor: meta.accent, accentDark: meta.dark })}</td>
              <td style="padding:4px 6px;">${render3DButton({ href: waUrl, label: 'WHATSAPP STUDIO', variant: 'secondary' })}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;

  const html = render3DEmailShell({
    title: `Order Update — ${orderNumber}`,
    preheader: `${orderNumber}: ${meta.label}${trackingNumber ? ` · Tracking ${trackingNumber}` : ''}`,
    eyebrow: `ORDER UPDATE · ${meta.label.toUpperCase()}`,
    headline: meta.headline,
    badgeText: `ORDER ID: ${orderNumber}`,
    dateLabel: formatOrderDate(new Date()),
    accentColor: meta.accent,
    accentDark: meta.dark,
    progressStep: meta.step,
    bodyHtml,
  });

  const text = [
    `VYBE BANGLADESH — ORDER UPDATE (${meta.label.toUpperCase()})`,
    `Order ID: ${orderNumber}`,
    `Hi ${customerName},`,
    meta.headline,
    ...(note ? [`Note: ${note}`] : []),
    ...(courierName ? [`Courier: ${courierName}`] : []),
    ...(trackingNumber ? [`Tracking Number: ${trackingNumber}`] : []),
    ``,
    `Track your order: ${trackUrl}`,
    `Support: ${supportEmail} | WhatsApp: ${WHATSAPP_DISPLAY}`,
  ].join('\n');

  return {
    subject: `Order Update (${meta.label}) — ${orderNumber} | VYBE`,
    html,
    text,
  };
};

/**
 * 3. 3D Custom Order QA Revision Request
 */
export const renderCustomOrderRevision3D = (user = {}, order = {}, rejectionReason = '') => {
  const clientUrl = getClientUrl();
  const supportEmail = getSupportEmail();
  const orderNumber = String(order.orderNumber || order.orderId || 'VYBE');
  const customerName = String(user.name || 'Collector');
  const reason = String(rejectionReason || 'Image resolution does not meet archival print standards.');
  const customizeUrl = `${clientUrl}/customize`;

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#3F3F46;">
      Hi <strong>${escapeHtml(customerName)}</strong>, our print technicians inspected your artwork for <strong>${escapeHtml(orderNumber)}</strong> and paused printing so you never receive a blurry or cropped frame. <strong>No charges were applied.</strong>
    </p>

    <div style="margin-bottom:18px;">
      ${renderElevatedCard(`
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#B91C1C;">QA REVISION NOTE</div>
        <div style="font-size:15px;font-weight:700;color:#111116;line-height:1.5;margin-top:6px;">${escapeHtml(reason)}</div>
      `, 'border-left:4px solid #B91C1C;background-color:#FFFBFB;')}
    </div>

    <div style="margin-bottom:24px;">
      ${renderElevatedCard(`
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#111116;margin-bottom:10px;">ARCHIVAL UPLOAD CHECKLIST</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:#3F3F46;line-height:1.65;">
          <tr><td width="20" valign="top" style="color:#E10600;font-weight:800;">01</td><td style="padding-bottom:6px;">Use <strong>300 DPI</strong> or minimum <strong>2000 × 2000 px</strong> source files.</td></tr>
          <tr><td width="20" valign="top" style="color:#E10600;font-weight:800;">02</td><td style="padding-bottom:6px;">Avoid compressed screenshots from social apps.</td></tr>
          <tr><td width="20" valign="top" style="color:#E10600;font-weight:800;">03</td><td>Keep text overlays clear of the outer bezel crop margin.</td></tr>
        </table>
      `)}
    </div>

    <div align="center">
      ${render3DButton({ href: customizeUrl, label: 'RE-UPLOAD IN CUSTOM STUDIO →', variant: 'primary' })}
    </div>`;

  const html = render3DEmailShell({
    title: `Custom Order Revision — ${orderNumber}`,
    preheader: `Action needed for ${orderNumber}: upload a higher-res file for archival print quality.`,
    eyebrow: 'CUSTOM STUDIO · QA REVISION',
    headline: 'Let’s sharpen your print.',
    badgeText: `ORDER ID: ${orderNumber}`,
    dateLabel: formatOrderDate(order.createdAt),
    accentColor: '#B91C1C',
    accentDark: '#7F1D1D',
    bodyHtml,
  });

  const text = [
    `VYBE BANGLADESH — CUSTOM ORDER REVISION REQUIRED`,
    `Order ID: ${orderNumber}`,
    `Hi ${customerName},`,
    `Reason: ${reason}`,
    `No charges were applied. Please re-upload at 300 DPI (min 2000x2000px):`,
    customizeUrl,
    `Support: ${supportEmail} | WhatsApp: ${WHATSAPP_DISPLAY}`,
  ].join('\n');

  return {
    subject: `Custom Order Revision Required — ${orderNumber} | VYBE`,
    html,
    text,
  };
};

/**
 * 4. 3D Keycap OTP Verification Code
 */
export const renderVerificationCode3D = ({ name = 'Collector', code = '', expiresMinutes = 10 } = {}) => {
  const supportEmail = getSupportEmail();
  const digits = String(code || '').trim().split('');

  const keycaps = digits
    .map(
      (d) => `
        <td style="padding:0 4px;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="width:44px;height:56px;background-color:#1C1C24;background-image:linear-gradient(180deg,#2B2B36 0%,#14141A 100%);border:1px solid #3E3E4A;border-bottom:5px solid #050507;border-radius:10px;box-shadow:0 10px 22px rgba(0,0,0,0.32),inset 0 1px 0 rgba(255,255,255,0.22);">
            <tr>
              <td align="center" valign="middle" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:26px;font-weight:800;color:#FFFFFF;line-height:50px;">${escapeHtml(d)}</td>
            </tr>
          </table>
        </td>`
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#3F3F46;">
      Hello <strong>${escapeHtml(name)}</strong>, enter this one-time verification code to access your VYBE account.
    </p>

    <div style="margin-bottom:20px;">
      ${renderElevatedCard(`
        <div align="center" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;color:#6E6E6A;margin-bottom:14px;">ONE-TIME PASSCODE</div>
        <table role="presentation" align="center" cellpadding="0" cellspacing="0">
          <tr>${keycaps}</tr>
        </table>
        <div align="center" style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:700;color:#E10600;margin-top:16px;">EXPIRES IN ${Number(expiresMinutes)} MINUTES</div>
      `, 'padding:6px;')}
    </div>

    ${renderElevatedCard(`
      <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#111116;margin-bottom:8px;">SECURITY NOTES</div>
      <div style="font-size:12px;color:#52525B;line-height:1.65;">
        • Never share this passcode with anyone.<br/>
        • VYBE staff will never ask for this code.<br/>
        • Didn’t request this? Safely ignore this email.
      </div>
    `)}`;

  const html = render3DEmailShell({
    title: 'Verify your VYBE Account',
    preheader: `Your VYBE verification code is ${String(code || '').trim()} (expires in ${expiresMinutes} minutes).`,
    eyebrow: 'IDENTITY VERIFICATION · OTP',
    headline: 'Your Studio Access Code.',
    badgeText: `EXPIRES IN ${Number(expiresMinutes)} MIN`,
    dateLabel: formatOrderDate(new Date()),
    accentColor: '#E10600',
    accentDark: '#9B0400',
    bodyHtml,
  });

  const text = [
    `VYBE BANGLADESH — VERIFICATION CODE`,
    `Hello ${name},`,
    `Your one-time verification code is: ${code}`,
    `This code expires in ${expiresMinutes} minutes.`,
    `Never share this code with anyone.`,
    `Support: ${supportEmail}`,
  ].join('\n');

  return {
    subject: `${String(code || '').trim()} is your VYBE verification code`,
    html,
    text,
  };
};

/**
 * 5. 3D Security / Login Alert
 */
export const renderSecurityAlert3D = ({
  name = 'Collector',
  suspicious = false,
  reason = '',
  time = '',
  device = 'Unknown Device',
  browser = 'Unknown Browser',
  os = 'Unknown OS',
  ip = 'Unknown IP',
  method = 'Password',
} = {}) => {
  const clientUrl = getClientUrl();
  const supportEmail = getSupportEmail();
  const accent = suspicious ? '#DC2626' : '#E10600';
  const dark = suspicious ? '#7F1D1D' : '#9B0400';
  const accountUrl = `${clientUrl}/account`;

  const row = (label, val, last = false) => `
    <tr>
      <td style="padding:8px 0;${last ? '' : 'border-bottom:1px solid #ECECE6;'}font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#6E6E6A;text-transform:uppercase;letter-spacing:0.6px;">${escapeHtml(label)}</td>
      <td align="right" style="padding:8px 0;${last ? '' : 'border-bottom:1px solid #ECECE6;'}font-size:13px;font-weight:600;color:#111116;">${escapeHtml(val)}</td>
    </tr>`;

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#3F3F46;">
      Hello <strong>${escapeHtml(name)}</strong>, ${
        suspicious
          ? 'we blocked a suspicious sign-in attempt to protect your VYBE account.'
          : 'a new sign-in to your VYBE account was just recorded. If this was you, no action is needed.'
      }
    </p>

    ${suspicious && reason ? `
      <div style="margin-bottom:18px;">
        ${renderElevatedCard(`
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#DC2626;">BLOCKED REASON</div>
          <div style="font-size:14px;font-weight:700;color:#111116;margin-top:4px;">${escapeHtml(reason)}</div>
        `, 'border-left:4px solid #DC2626;background-color:#FFF5F5;')}
      </div>` : ''}

    <div style="margin-bottom:24px;">
      ${renderElevatedCard(`
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#111116;border-bottom:2px solid #111116;padding-bottom:8px;margin-bottom:4px;">SESSION TELEMETRY</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row('Time', time || new Date().toUTCString())}
          ${row('Method', method)}
          ${row('Device', device)}
          ${row('Browser / OS', `${browser} · ${os}`)}
          ${row('IP Address', ip, true)}
        </table>
      `)}
    </div>

    <div align="center">
      ${render3DButton({ href: accountUrl, label: 'REVIEW ACCOUNT SECURITY →', variant: 'primary', accentColor: accent, accentDark: dark })}
    </div>`;

  const html = render3DEmailShell({
    title: suspicious ? 'Suspicious Login Blocked' : 'New Login Detected',
    preheader: suspicious
      ? `Blocked suspicious sign-in attempt on your VYBE account (${ip}).`
      : `New login to your VYBE account from ${device} (${browser}).`,
    eyebrow: suspicious ? 'SECURITY ALERT · BLOCKED' : 'VYBE SECURITY · SIGN-IN',
    headline: suspicious ? 'Suspicious Sign-In Blocked.' : 'New Login Detected.',
    badgeText: suspicious ? 'HIGH PRIORITY' : 'SESSION ALERT',
    dateLabel: formatOrderDate(new Date()),
    accentColor: accent,
    accentDark: dark,
    bodyHtml,
  });

  const text = [
    `VYBE SECURITY — ${suspicious ? 'SUSPICIOUS SIGN-IN BLOCKED' : 'NEW LOGIN DETECTED'}`,
    `Hello ${name},`,
    ...(suspicious && reason ? [`Blocked reason: ${reason}`] : []),
    `Time: ${time}`,
    `Method: ${method}`,
    `Device: ${device}`,
    `Browser / OS: ${browser} · ${os}`,
    `IP: ${ip}`,
    `Review account security: ${accountUrl}`,
    `Support: ${supportEmail}`,
  ].join('\n');

  return {
    subject: suspicious
      ? 'Suspicious Login Attempt Blocked | VYBE Security'
      : 'New Login to Your VYBE Account',
    html,
    text,
  };
};
