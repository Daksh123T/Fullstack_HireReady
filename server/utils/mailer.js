import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedCredsKey = '';

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getTransporter = () => {
  // Reload .env so edits to EMAIL_USER / EMAIL_PASS take effect even under node --watch
  dotenv.config({ override: true });

  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').trim();

  if (!user || !pass) {
    return null;
  }

  const credsKey = `${user}:${pass}`;
  if (!cachedTransporter || cachedCredsKey !== credsKey) {
    cachedTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    cachedCredsKey = credsKey;
  }

  return cachedTransporter;
};

/**
 * Sends an email confirmation link after registration or resend.
 * Never throws so auth endpoints never crash if SMTP fails.
 */
export const sendVerificationEmail = async ({ name, email, token }) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.error(
        '[Mailer] Skipped confirmation email: EMAIL_USER or EMAIL_PASS is missing in .env'
      );
      return;
    }

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const confirmUrl = `${clientUrl}/verify-email?token=${encodeURIComponent(token)}`;
    const safeName = escapeHtml(name || 'Candidate');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
        <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #4338ca); padding: 24px 28px; color: #ffffff;">
            <div style="font-size: 22px; font-weight: 800; letter-spacing: -0.3px;">
              HireReady
            </div>
            <div style="font-size: 13px; color: #e0e7ff; margin-top: 4px;">
              Practice the full placement drive before the real one
            </div>
          </div>

          <div style="padding: 28px;">
            <h1 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">
              Confirm your HireReady account
            </h1>
            <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
              Hi ${safeName}, thanks for signing up! Click the button below to confirm your Gmail ID and activate your HireReady account.
            </p>

            <div style="margin: 26px 0; text-align: center;">
              <a
                href="${confirmUrl}"
                style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 12px;"
              >
                Confirm my account
              </a>
            </div>

            <p style="margin: 0 0 10px; font-size: 12px; color: #64748b; line-height: 1.5;">
              This confirmation link expires in <strong>24 hours</strong>.
            </p>
            <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5; word-break: break-all;">
              If the button doesn't work, copy and paste this link into your browser:<br />
              <a href="${confirmUrl}" style="color: #4f46e5;">${escapeHtml(confirmUrl)}</a>
            </p>
          </div>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"HireReady" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Confirm your HireReady account',
      html,
    });
    console.log(`[Mailer] Confirmation email sent to ${email}`);
  } catch (err) {
    console.error('[Mailer] Failed to send confirmation email:', err.message);
  }
};

/**
 * Sends a welcome email asynchronously after user registration.
 * Never throws so registration is never blocked if email delivery fails.
 */
export const sendWelcomeEmail = async ({ name, email }) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.error(
        '[Mailer] Skipped welcome email: EMAIL_USER or EMAIL_PASS is missing in .env'
      );
      return;
    }

    const safeName = escapeHtml(name || 'Candidate');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
        <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #4338ca); padding: 24px 28px; color: #ffffff;">
            <div style="font-size: 22px; font-weight: 800; letter-spacing: -0.3px;">
              HireReady
            </div>
            <div style="font-size: 13px; color: #e0e7ff; margin-top: 4px;">
              Practice the full placement drive before the real one
            </div>
          </div>

          <div style="padding: 28px;">
            <h1 style="margin: 0 0 12px; font-size: 20px; color: #0f172a;">
              Welcome to HireReady, ${safeName}!
            </h1>
            <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #475569;">
              Your account is ready. Experience a realistic three-round campus placement simulation designed to sharpen your readiness:
            </p>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 22px;">
              <p style="margin: 0 0 10px; font-size: 13px; color: #1e293b;">
                <strong>1. Aptitude Round:</strong> Timed Quantitative, Logical, and Verbal MCQs.
              </p>
              <p style="margin: 0 0 10px; font-size: 13px; color: #1e293b;">
                <strong>2. Technical Round:</strong> Core CS concepts across DBMS, OS, DSA, and OOP.
              </p>
              <p style="margin: 0; font-size: 13px; color: #1e293b;">
                <strong>3. HR Round:</strong> Craft and speak your "Tell me about yourself" pitch with delivery analytics.
              </p>
            </div>

            <a
              href="http://localhost:5173"
              style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;"
            >
              Start your drive
            </a>
          </div>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"HireReady" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Welcome to HireReady',
      html,
    });
    console.log(`[Mailer] Welcome email sent to ${email}`);
  } catch (err) {
    console.error('[Mailer] Failed to send welcome email:', err.message);
  }
};

/**
 * Sends a login notification email asynchronously after successful sign-in.
 * Never throws so login is never blocked if email delivery fails.
 */
export const sendLoginAlertEmail = async ({ name, email }) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      console.error(
        '[Mailer] Skipped login alert email: EMAIL_USER or EMAIL_PASS is missing in .env'
      );
      return;
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const safeName = escapeHtml(name || 'Candidate');

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
        <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #2563eb, #4338ca); padding: 20px 24px; color: #ffffff;">
            <div style="font-size: 20px; font-weight: 800;">HireReady</div>
          </div>

          <div style="padding: 24px;">
            <h2 style="margin: 0 0 10px; font-size: 18px; color: #0f172a;">
              New login to your HireReady account
            </h2>
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #475569;">
              Hi ${safeName}, we detected a new sign-in to your HireReady account.
            </p>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; font-size: 13px; color: #1e293b; margin-bottom: 16px;">
              <div><strong>Date:</strong> ${escapeHtml(dateStr)}</div>
              <div style="margin-top: 4px;"><strong>Time:</strong> ${escapeHtml(timeStr)}</div>
            </div>

            <p style="margin: 0; font-size: 13px; font-weight: 600; color: #b91c1c;">
              If this wasn't you, change your password.
            </p>
          </div>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"HireReady" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'New login to your HireReady account',
      html,
    });
    console.log(`[Mailer] Login alert email sent to ${email}`);
  } catch (err) {
    console.error('[Mailer] Failed to send login alert email:', err.message);
  }
};
