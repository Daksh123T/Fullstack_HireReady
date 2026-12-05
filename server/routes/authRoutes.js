import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';

const router = express.Router();

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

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

    await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      isVerified: true,
    });

    return res.status(201).json({
      message: 'Account created successfully',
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

    const token = signToken(user);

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

// POST /api/auth/google
router.post('/google', async (req, res, next) => {
  try {
    const credential = req.body?.credential || req.body?.idToken || req.body?.token;
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ message: 'Google credential token is required' });
    }

    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!googleClientId) {
      console.error('[Auth] GOOGLE_CLIENT_ID is missing in server environment');
      return res.status(503).json({
        message: 'Google sign-in is not configured on the server (missing GOOGLE_CLIENT_ID).',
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
      console.error('[Auth] Google token verification failed:', verifyErr);
      return res.status(401).json({
        message: 'Google sign-in verification failed. Please try again.',
      });
    }

    const rawEmail = String(payload?.email || '').trim();
    if (payload?.email_verified !== true || !GMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        message: 'Only a valid @gmail.com account is allowed',
      });
    }

    const normalizedEmail = rawEmail.toLowerCase();
    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (!user.isVerified) {
        user.isVerified = true;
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
    console.error('[Auth] Unexpected Google sign-in error:', err);
    return next(err);
  }
});

export default router;
