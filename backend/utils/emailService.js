import { sendEmail } from './emailVerification.js';
import {
  safeImageUrl,
  renderOrderConfirmation3D,
  renderOrderStatusUpdate3D,
  renderCustomOrderRevision3D,
} from './emailTemplates3D.js';

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@vybe.bd';
const CONFIRMATION_FROM =
  process.env.CONFIRMATION_FROM ||
  process.env.RESEND_FROM ||
  'VYBE Orders <confirmation@vybe.bd>';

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
    : Math.max(0, subtotal - Number(order.pricing?.discount || 0)) + deliveryCharge;

  const methodMap = {
    cod: 'Cash On Delivery',
    bkash: 'bKash',
    nagad: 'Nagad',
    rocket: 'Rocket',
  };
  const paymentMethod =
    methodMap[String(order.paymentMethod || '').toLowerCase()] ||
    String(order.paymentMethod || 'Cash On Delivery');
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

const buildOrderConfirmationEmail = (order, kind = 'auto') =>
  renderOrderConfirmation3D(normalizeOrderForEmail(order, kind));

// Send email wrapper function (supports positional or single-object signature)
const sendEmailWrapper = async (to, subject, html, options = {}) => {
  try {
    let recipient = to;
    let subj = subject;
    let body = html;
    let opts = options;

    if (to && typeof to === 'object' && !Array.isArray(to)) {
      ({ to: recipient, subject: subj, html: body, ...opts } = to);
    }

    const result = await sendEmail({
      from: opts.from || CONFIRMATION_FROM,
      replyTo: opts.replyTo || SUPPORT_EMAIL,
      to: recipient,
      subject: subj,
      html: body,
      ...(opts.text ? { text: opts.text } : {}),
    });

    if (result.success) {
      console.log('✅ Email sent:', result.messageId);
      return { success: true, messageId: result.messageId };
    }
    console.error('❌ Email sending failed:', result.error);
    return { success: false, error: result.error };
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
  const { subject, html, text } = renderOrderStatusUpdate3D(order, statusUpdate);
  return sendEmailWrapper(userEmail, subject, html, {
    from: CONFIRMATION_FROM,
    replyTo: SUPPORT_EMAIL,
    text,
  });
};

const sendCustomOrderRejectionEmail = async (user, order, rejectionReason) => {
  const { subject, html, text } = renderCustomOrderRevision3D(user, order, rejectionReason);
  return sendEmailWrapper(user.email, subject, html, {
    from: CONFIRMATION_FROM,
    replyTo: SUPPORT_EMAIL,
    text,
  });
};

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

const sendPipelineStatusUpdate = async (order, statusUpdate) => {
  const recipient = String(order?.email || '').trim();
  if (!recipient) {
    return { success: false, skipped: true };
  }
  return sendOrderStatusUpdate(order, recipient, statusUpdate);
};

export {
  buildOrderConfirmationEmail,
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  sendEmailWrapper as sendEmail,
  sendCustomOrderRejectionEmail,
  sendPipelineOrderConfirmation,
  sendPipelineStatusUpdate,
};
