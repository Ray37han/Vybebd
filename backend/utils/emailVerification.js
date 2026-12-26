import { Resend } from 'resend';
import crypto from 'crypto';
import User from '../models/User.js';
import { renderVerificationCode3D } from './emailTemplates3D.js';

// Initialize Resend with API key
const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Generate a secure 6-digit verification code
 */
export const generateVerificationCode = () => {
  const buffer = crypto.randomBytes(3);
  const code = parseInt(buffer.toString('hex'), 16) % 1000000;
  return code.toString().padStart(6, '0');
};

/**
 * Send any email via Resend (generic helper)
 * @param {Object} options - Email options { to, subject, html, from }
 * @returns {Object} { success, data/error }
 */
export const sendEmail = async ({ to, subject, html, text, from, replyTo }) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      console.error('❌ RESEND_API_KEY is not configured');
      return { success: false, error: 'Email service not configured' };
    }

    const sender = from || process.env.RESEND_FROM || 'VYBE Security <security@vybe.bd>';
    const recipients = Array.isArray(to) ? to : [to];

    const { data, error } = await resend.emails.send({
      from: sender,
      to: recipients,
      replyTo: replyTo || process.env.SUPPORT_EMAIL || 'support@vybe.bd',
      subject,
      html,
      ...(text ? { text } : {}),
    });

    if (error) {
      console.error('❌ Resend API Error:', error);
      return { success: false, error: error.message || 'Failed to send email' };
    }

    console.log('✅ Email sent successfully via Resend:', data?.id);
    return { success: true, data, messageId: data?.id };
  } catch (err) {
    console.error('❌ Unexpected email error:', err);
    return { success: false, error: err.message || 'Email send failed' };
  }
};

/**
 * Send verification code email to user
 * @param {string} userId - MongoDB User ID
 * @param {string} email - User's email address
 * @param {string} name - User's name
 * @returns {Object} { success, data/error, expiresAt }
 */
export const sendVerificationEmail = async (userId, email, name, preGeneratedCode = null, preGeneratedExpires = null) => {
  try {
    // Generate or use pre-generated code
    const verificationCode = preGeneratedCode || generateVerificationCode();
    const codeExpires = preGeneratedExpires || new Date(Date.now() + 10 * 60 * 1000);

    // Update user with verification code (only if we generated it)
    if (!preGeneratedCode) {
      await User.findByIdAndUpdate(userId, {
        verificationCode,
        codeExpires
      });
    }

    const { subject, html, text } = renderVerificationCode3D({
      name,
      code: verificationCode,
      expiresMinutes: 10,
    });

    // Send email using Resend
    const sender = process.env.RESEND_FROM || 'VYBE Security <security@vybe.bd>';
    const result = await sendEmail({
      from: sender,
      to: email,
      subject,
      html,
      text,
    });

    if (!result.success) {
      console.error('❌ Failed to send verification email to:', email);
      return { success: false, error: result.error };
    }

    console.log(`✅ Verification email sent to ${email}`);
    return { 
      success: true, 
      data: result.data,
      messageId: result.messageId,
      expiresAt: codeExpires 
    };

  } catch (err) {
    console.error('❌ sendVerificationEmail error:', err);
    return { 
      success: false, 
      error: err.message || 'Failed to send verification email' 
    };
  }
};

/**
 * Verify the code entered by user
 * @param {string} email - User's email
 * @param {string} code - 6-digit code entered by user
 */
export const verifyCode = async (email, code) => {
  try {
    // Find user with verification code
    const user = await User.findOne({ 
      email,
      verificationCode: code 
    }).select('+password');

    if (!user) {
      return {
        success: false,
        message: 'Invalid verification code'
      };
    }

    // Check if code has expired
    if (new Date() > user.codeExpires) {
      // Clear expired code
      await User.findByIdAndUpdate(user._id, {
        verificationCode: null,
        codeExpires: null
      });

      return {
        success: false,
        message: 'Verification code has expired. Please request a new one.'
      };
    }

    // Clear verification code after successful verification
    await User.findByIdAndUpdate(user._id, {
      verificationCode: null,
      codeExpires: null
    });

    return {
      success: true,
      user
    };

  } catch (error) {
    console.error('❌ Code verification error:', error);
    throw new Error(`Failed to verify code: ${error.message}`);
  }
};
