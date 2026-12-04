import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import {
  sendLoginAlertEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from '../utils/mailer.js';

const router = express.Router();

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

// In-memory cooldown backup per normalized email (supplemented by DB timestamp)
const resendCooldownMap = new Map();

const validatePassword = (password = '') => {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character';
  }
  return null;
};

const hashVerificationToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const generateVerificationToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashVerificationToken(rawToken);
  const expiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_MS);
  return { rawToken, tokenHash, expiresAt };
};

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const trimmedEmail = String(email || '').trim();
    if (!GMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Only a valid @gmail.com ID is allowed' });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const normalizedEmail = trimmedEmail.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'This Gmail ID is already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const { rawToken, tokenHash, expiresAt } = generateVerificationToken();
    const now = new Date();

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      isVerified: false,
      verifyTokenHash: tokenHash,
      verifyTokenExpires: expiresAt,
      lastVerificationSentAt: now,
    });

    resendCooldownMap.set(normalizedEmail, now.getTime());

    // Send confirmation link asynchronously without blocking response
    void sendVerificationEmail({
      name: user.name,
      email: user.email,
      token: rawToken,
    }).catch((mailErr) => {
      console.error('[Auth] Unexpected verification email error:', mailErr.message);
    });

    return res.status(201).json({
      message: 'Check your mail to confirm your account',
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/verify-email
router.post('/verify-email', async (req, res, next) => {
  try {
    const rawToken = req.body?.token ?? req.query?.token;

    if (!rawToken || !String(rawToken).trim()) {
      return res.status(400).json({ message: 'Verification token is missing' });
    }

    const tokenHash = hashVerificationToken(String(rawToken).trim());
    const user = await User.findOne({ verifyTokenHash: tokenHash });

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or already used confirmation link.',
      });
    }

    if (!user.verifyTokenExpires || user.verifyTokenExpires.getTime() < Date.now()) {
      return res.status(400).json({
        message: 'Confirmation link has expired. Please request a new one.',
      });
    }

    user.isVerified = true;
    user.verifyTokenHash = null;
    user.verifyTokenExpires = null;
    await user.save();

    void sendWelcomeEmail({ name: user.name, email: user.email }).catch((mailErr) => {
      console.error('[Auth] Unexpected welcome email error:', mailErr.message);
    });

    return res.json({
      message: 'Email confirmed! Your account is now active.',
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', async (req, res, next) => {
  try {
    const trimmedEmail = String(req.body?.email || '').trim();
    if (!GMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Only a valid @gmail.com ID is allowed' });
    }

    const normalizedEmail = trimmedEmail.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'This Gmail ID is not registered' });
    }

    if (user.isVerified) {
      return res.status(400).json({
        message: 'This account is already verified. Please sign in.',
      });
    }

    const lastSentMs = Math.max(
      user.lastVerificationSentAt ? user.lastVerificationSentAt.getTime() : 0,
      resendCooldownMap.get(normalizedEmail) || 0
    );
    const elapsedMs = Date.now() - lastSentMs;

    if (lastSentMs > 0 && elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return res.status(429).json({
        message: `Please wait ${retryAfterSeconds}s before requesting another confirmation email.`,
        retryAfterSeconds,
      });
    }

    const { rawToken, tokenHash, expiresAt } = generateVerificationToken();
    const now = new Date();

    user.verifyTokenHash = tokenHash;
    user.verifyTokenExpires = expiresAt;
    user.lastVerificationSentAt = now;
    await user.save();

    resendCooldownMap.set(normalizedEmail, now.getTime());

    void sendVerificationEmail({
      name: user.name,
      email: user.email,
      token: rawToken,
    }).catch((mailErr) => {
      console.error('[Auth] Unexpected resend email error:', mailErr.message);
    });

    return res.json({
      message: 'Confirmation email resent. Check your inbox.',
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    const trimmedEmail = String(email || '').trim();
    if (!GMAIL_REGEX.test(trimmedEmail)) {
      return res.status(400).json({ message: 'Only a valid @gmail.com ID is allowed' });
    }

    const normalizedEmail = trimmedEmail.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'This Gmail ID is not registered' });
    }

    if (user.authProvider === 'google' || !user.password) {
      return res.status(403).json({
        message: 'This account uses Google sign-in. Please click Continue with Google.',
      });
    }

    const isMatch = await bcrypt.compare(String(password || ''), user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Please confirm your email first' });
    }

    const token = signToken(user);

    // Fire-and-forget login alert email so sign-in response is never blocked
    void sendLoginAlertEmail({ name: user.name, email: user.email }).catch((mailErr) => {
      console.error('[Auth] Unexpected login alert email error:', mailErr.message);
    });

    return res.json({
      token,
      name: user.name,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/google-config (exposes public Google Web Client ID only, never secrets)
router.get('/google-config', (_req, res) => {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const isConfigured = Boolean(
    clientId && !clientId.startsWith('your_google_client_id')
  );
  return res.json({ googleClientId: isConfigured ? clientId : '' });
});

// POST /api/auth/google
router.post('/google', async (req, res, next) => {
  try {
    const credential = req.body?.credential || req.body?.idToken || req.body?.token;
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ message: 'Google credential token is required' });
    }

    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (
      !googleClientId ||
      googleClientId.startsWith('your_google_client_id')
    ) {
      console.error('[Auth] GOOGLE_CLIENT_ID is not configured in server .env');
      return res.status(500).json({
        message: 'Google sign-in is not configured on the server.',
      });
    }

    let payload;
    try {
      const client = new OAuth2Client(googleClientId);
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      console.error('[Auth] Google token verification failed:', verifyErr.message);
      return res.status(401).json({
        message: 'Google sign-in verification failed. Please try again.',
      });
    }

    const rawEmail = String(payload?.email || '').trim();
    if (!payload?.email_verified || !GMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        message: 'Only a valid @gmail.com account is allowed',
      });
    }

    const normalizedEmail = rawEmail.toLowerCase();
    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (!user.isVerified) {
        user.isVerified = true;
        user.verifyTokenHash = null;
        user.verifyTokenExpires = null;
        await user.save();
      }
    } else {
      const displayName =
        String(payload?.name || '').trim() || normalizedEmail.split('@')[0];
      user = await User.create({
        name: displayName,
        email: normalizedEmail,
        isVerified: true,
        authProvider: 'google',
      });
    }

    const token = signToken(user);

    // Fire-and-forget login alert email so Google sign-in response is never blocked
    void sendLoginAlertEmail({ name: user.name, email: user.email }).catch((mailErr) => {
      console.error('[Auth] Unexpected Google login alert email error:', mailErr.message);
    });

    return res.json({
      token,
      name: user.name,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
