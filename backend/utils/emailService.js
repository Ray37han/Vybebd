import { sendEmail } from './emailVerification.js';

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'support@vybe.bd';
const CONFIRMATION_FROM =
  process.env.CONFIRMATION_FROM ||
  process.env.RESEND_FROM ||
  'VYBE Orders <confirmation@vybe.bd>';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Email templates
const getOrderConfirmationEmail = (order) => {
  const itemsList = order.items
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">
        ${item.product?.name || 'Product'}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">
        ${item.size}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">
        ${item.quantity}
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">
        ৳${item.price * item.quantity}
      </td>
    </tr>
  `
    )
    .join('');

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
    .order-details { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .total { font-size: 18px; font-weight: bold; color: #667eea; }
    .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 style="margin: 0;">🎉 Order Confirmed!</h1>
      <p style="margin: 10px 0 0 0;">Thank you for your order at VYBE</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${order.shippingAddress?.name}</strong>,</p>
      
      <p>Your order has been successfully placed! We're excited to get your ${order.hasCustomItems ? 'custom' : 'customizable'} posters ready for you.</p>
      
      ${order.hasCustomItems ? `
        <div style="background: #fef3c7; border: 1px solid #fbbf24; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0;"><strong>🎨 Custom Order Notice:</strong> Your order contains custom items that require admin review for quality assurance.</p>
          <p style="margin: 10px 0 0 0;">Our team will review your custom design within 24 hours. You'll receive an email once your order is approved and moves to production!</p>
        </div>
      ` : ''}
      
      <div class="order-details">
        <h2 style="margin-top: 0; color: #667eea;">Order Details</h2>
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-GB', { 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric' 
        })}</p>
        <p><strong>Payment Method:</strong> ${order.paymentMethod === 'bkash' ? 'bKash' : 'Cash on Delivery'}</p>
        ${order.paymentInfo?.transactionId ? `<p><strong>Transaction ID:</strong> ${order.paymentInfo.transactionId}</p>` : ''}
      </div>
      
      <h3>Order Items</h3>
      <table class="table">
        <thead>
          <tr style="background: #f3f4f6;">
            <th style="padding: 10px; text-align: left;">Product</th>
            <th style="padding: 10px; text-align: center;">Size</th>
            <th style="padding: 10px; text-align: center;">Quantity</th>
            <th style="padding: 10px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsList}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="3" style="padding: 10px; text-align: right;">Subtotal:</td>
            <td style="padding: 10px; text-align: right;">৳${order.pricing?.subtotal}</td>
          </tr>
          <tr>
            <td colspan="3" style="padding: 10px; text-align: right;">Shipping:</td>
            <td style="padding: 10px; text-align: right;">৳${order.pricing?.shippingCost || 0}</td>
          </tr>
          <tr class="total">
            <td colspan="3" style="padding: 10px; text-align: right;">Total:</td>
            <td style="padding: 10px; text-align: right;">৳${order.pricing?.total}</td>
          </tr>
        </tfoot>
      </table>
      
      <h3>Shipping Address</h3>
      <div class="order-details">
        <p><strong>${order.shippingAddress?.name}</strong></p>
        <p>${order.shippingAddress?.phone}</p>
        <p>${order.shippingAddress?.street}</p>
        <p>${order.shippingAddress?.city}, ${order.shippingAddress?.zipCode || ''}</p>
        <p>${order.shippingAddress?.country || 'Bangladesh'}</p>
      </div>
      
      ${order.paymentMethod === 'bkash' && order.paymentInfo?.status === 'pending' ? `
        <div style="background: #fef3c7; border: 1px solid #fbbf24; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0;"><strong>⚠️ Payment Required:</strong> Please complete your bKash payment to confirm your order.</p>
          <p style="margin: 10px 0 0 0;">Send ৳${order.pricing?.total} to <strong>01410809138</strong> and update your transaction ID.</p>
        </div>
      ` : ''}
      
      <p>We'll send you another email when your order ships. If you have any questions, feel free to contact us!</p>
      
      <div style="text-align: center;">
        <a href="${process.env.CLIENT_URL || 'https://vybe.bd'}/my-orders" class="button">Track Your Order</a>
      </div>
    </div>
    
    <div class="footer">
      <p><strong>VYBE - Customizable Posters</strong></p>
      <p>Thank you for shopping with us!</p>
      <p style="color: #999; margin-top: 10px;">This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
  `;
};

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
  const subject = `Order Confirmation - ${order.orderNumber}`;
  const html = getOrderConfirmationEmail(order);
  return sendEmailWrapper(userEmail, subject, html);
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
const getPipelineOrderConfirmationEmail = (order) => {
  const clientUrl = process.env.CLIENT_URL || 'https://vybe.bd';
  const products = Array.isArray(order.products) && order.products.length > 0
    ? order.products
    : [{
        name: order.productName,
        quantity: order.quantity || 1,
        price: order.price || 0,
      }];

  const rowsHtml = products
    .map((item) => {
      const meta = [item.size, item.tier, item.frame]
        .filter((v) => v && v !== 'No Frame')
        .map(escapeHtml)
        .join(' · ');
      const qty = Number(item.quantity || 1);
      const lineTotal = Math.round(Number(item.price || 0) * qty);
      return `
        <tr>
          <td style="padding: 12px 10px; border-bottom: 1px solid #e5e5e5;">
            <div style="font-weight: 600; color: #111;">${escapeHtml(item.name)}</div>
            ${meta ? `<div style="font-size: 12px; color: #666; margin-top: 2px;">${meta}</div>` : ''}
          </td>
          <td style="padding: 12px 10px; border-bottom: 1px solid #e5e5e5; text-align: center; color: #333;">${qty}</td>
          <td style="padding: 12px 10px; border-bottom: 1px solid #e5e5e5; text-align: right; font-weight: 600; color: #111;">৳${lineTotal.toLocaleString('en-BD')}</td>
        </tr>`;
    })
    .join('');

  const subtotal = Math.round(Number(order.subtotal ?? 0));
  const deliveryCharge = Math.round(Number(order.deliveryCharge ?? 0));
  const total = Math.round(Number(order.total ?? subtotal + deliveryCharge));

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:24px 12px;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#111;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #111;">
    <div style="background:#111111;color:#ffffff;padding:24px 28px;border-bottom:3px solid #E10600;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#E10600;font-weight:700;">VYBE BANGLADESH · ORDER CONFIRMED</div>
      <h1 style="margin:8px 0 0;font-size:24px;line-height:1.2;">Thank you, ${escapeHtml(order.customerName)}!</h1>
      <p style="margin:6px 0 0;font-size:13px;color:#d4d4d4;">Order ID: <strong style="color:#fff;">${escapeHtml(order.orderId)}</strong></p>
    </div>

    <div style="padding:28px;">
      <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#333;">
        We've received your order and our studio team is preparing it. Our dispatch team will confirm via phone/WhatsApp within 24 hours.
      </p>

      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
        <thead>
          <tr style="background:#f5f5f4;border-top:1px solid #111;border-bottom:1px solid #111;">
            <th style="padding:10px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Item</th>
            <th style="padding:10px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Qty</th>
            <th style="padding:10px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:8px 10px;text-align:right;color:#555;">Subtotal</td>
            <td style="padding:8px 10px;text-align:right;color:#111;">৳${subtotal.toLocaleString('en-BD')}</td>
          </tr>
          <tr>
            <td colspan="2" style="padding:8px 10px;text-align:right;color:#555;">Delivery (${escapeHtml(order.district)})</td>
            <td style="padding:8px 10px;text-align:right;color:#111;">৳${deliveryCharge.toLocaleString('en-BD')}</td>
          </tr>
          <tr style="border-top:2px solid #111;">
            <td colspan="2" style="padding:12px 10px;text-align:right;font-weight:700;font-size:16px;">Total Payable</td>
            <td style="padding:12px 10px;text-align:right;font-weight:700;font-size:16px;color:#E10600;">৳${total.toLocaleString('en-BD')}</td>
          </tr>
        </tfoot>
      </table>

      <div style="background:#f5f5f4;border:1px solid #e5e5e5;padding:16px;margin:20px 0;font-size:13px;line-height:1.6;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#666;margin-bottom:6px;">Delivery &amp; Payment</div>
        <div><strong>Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.district)}</div>
        <div><strong>Phone:</strong> ${escapeHtml(order.phone)}</div>
        <div><strong>Payment:</strong> ${escapeHtml(order.paymentMethod)}${order.transactionId ? ` (TrxID: ${escapeHtml(order.transactionId)})` : ''}</div>
      </div>

      <div style="text-align:center;margin:24px 0 8px;">
        <a href="${escapeHtml(clientUrl)}/my-orders" style="display:inline-block;padding:12px 28px;background:#E10600;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Track Your Order</a>
      </div>
    </div>

    <div style="background:#f5f5f4;border-top:1px solid #e5e5e5;padding:18px 28px;text-align:center;font-size:12px;color:#666;line-height:1.6;">
      Need help? Reply to this email or contact <a href="mailto:${escapeHtml(SUPPORT_EMAIL)}" style="color:#111;font-weight:600;">${escapeHtml(SUPPORT_EMAIL)}</a> · WhatsApp: +880 1410-809138<br/>
      © ${new Date().getFullYear()} VYBE Bangladesh · vybe.bd
    </div>
  </div>
</body>
</html>`;
};

const sendPipelineOrderConfirmation = async (order) => {
  const recipient = String(order?.email || '').trim();
  if (!recipient) {
    return { success: false, skipped: true };
  }
  const subject = `Order Confirmed — ${order.orderId} | VYBE`;
  const html = getPipelineOrderConfirmationEmail(order);
  return sendEmailWrapper(recipient, subject, html, {
    from: CONFIRMATION_FROM,
    replyTo: SUPPORT_EMAIL,
  });
};

export {
  sendOrderConfirmation,
  sendOrderStatusUpdate,
  sendEmailWrapper as sendEmail,
  sendCustomOrderRejectionEmail,
  sendPipelineOrderConfirmation,
};
