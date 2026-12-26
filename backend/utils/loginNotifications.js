// Login Notification Email Service
import { sendEmail } from './emailVerification.js';
import { parseUserAgent } from './deviceFingerprint.js';
import { renderSecurityAlert3D } from './emailTemplates3D.js';

/**
 * Send login notification email
 */
export const sendLoginNotification = async (user, req, loginMethod = 'otp') => {
  try {
    const deviceInfo = parseUserAgent(req.headers['user-agent']);
    const ip = req.ip || req.connection?.remoteAddress || 'Unknown IP';
    const timestamp = new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'Asia/Dhaka',
    });

    const loginMethodText = {
      otp: 'Email Verification Code',
      'backup-code': 'Backup Code',
      'trusted-device': 'Trusted Device',
    };

    const { subject, html, text } = renderSecurityAlert3D({
      name: user.name,
      suspicious: false,
      time: timestamp,
      device: deviceInfo.deviceName || 'Unknown Device',
      browser: deviceInfo.browser || 'Unknown Browser',
      os: deviceInfo.os || 'Unknown OS',
      ip,
      method: loginMethodText[loginMethod] || loginMethod,
    });

    return await sendEmail({
      from: process.env.RESEND_FROM || 'VYBE Security <security@vybe.bd>',
      to: user.email,
      subject,
      html,
      text,
    });
  } catch (error) {
    console.error('Error sending login notification:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send suspicious login alert
 */
export const sendSuspiciousLoginAlert = async (user, req, reason) => {
  try {
    const deviceInfo = parseUserAgent(req.headers['user-agent']);
    const ip = req.ip || req.connection?.remoteAddress || 'Unknown IP';
    const timestamp = new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'Asia/Dhaka',
    });

    const { subject, html, text } = renderSecurityAlert3D({
      name: user.name,
      suspicious: true,
      reason: reason || 'Unrecognized login attempt',
      time: timestamp,
      device: deviceInfo.deviceName || 'Unknown Device',
      browser: deviceInfo.browser || 'Unknown Browser',
      os: deviceInfo.os || 'Unknown OS',
      ip,
      method: 'Blocked Attempt',
    });

    return await sendEmail({
      from: process.env.RESEND_FROM || 'VYBE Security <security@vybe.bd>',
      to: user.email,
      subject,
      html,
      text,
    });
  } catch (error) {
    console.error('Error sending suspicious login alert:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

export default {
  sendLoginNotification,
  sendSuspiciousLoginAlert,
};
