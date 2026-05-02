import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { authenticate, sanitizeUser, signToken } from '../middleware/auth.js';
import {
  generateEmailVerificationToken,
  getEmailVerificationExpiry,
  hashVerificationToken,
  isEmailServiceConfigured,
  sendVerificationEmail,
} from '../utils/email.js';

const router = express.Router();
const canSendVerificationEmail = () => isEmailServiceConfigured();
const isEmailVerificationRequired = process.env.EMAIL_VERIFICATION_REQUIRED !== 'false';

// Faculty email pattern validation - supports multiple university domains
const FACULTY_EMAIL_PATTERNS = {
  'CUET': /@cuet\.ac\.bd$/i,
  'BUET': /@buet\.ac\.bd$/i,
  'KUET': /@kuet\.ac\.bd$/i,
  'RUET': /@ruet\.ac\.bd$/i,
};

const isFacultyEmail = (email, university) => {
  const pattern = FACULTY_EMAIL_PATTERNS[university];
  return pattern ? pattern.test(email.toLowerCase()) : false;
};

const getRequestAppUrl = (req) => {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (origin.startsWith('http://') || origin.startsWith('https://')) {
    return origin;
  }

  const referer = typeof req.headers.referer === 'string' ? req.headers.referer.trim() : '';
  if (referer) {
    try {
      const parsed = new URL(referer);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return undefined;
    }
  }

  return undefined;
};

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, university, role = 'student' } = req.body;

    if (!name || !email || !password || !university) {
      return res.status(400).json({ message: 'Name, email, password, and university are required.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    // Faculty email validation
    if (role === 'faculty') {
      if (!isFacultyEmail(email, university)) {
        return res.status(400).json({ 
          message: `Please use your official faculty email from ${university} (e.g., firstname.lastname@${university.toLowerCase()}.ac.bd)` 
        });
      }
    }

    const normalizedEmail = email.toLowerCase();
    const emailServiceAvailable = canSendVerificationEmail();

    if (isEmailVerificationRequired && !emailServiceAvailable) {
      return res.status(503).json({
        message:
          'Email verification is enabled but SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, and APP_URL in backend/.env.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail }).select('+emailVerificationTokenHash +emailVerificationTokenExpiresAt');
    if (existingUser) {
      if (existingUser.emailVerified) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }

      existingUser.name = name;
      existingUser.passwordHash = await bcrypt.hash(password, 10);
      existingUser.university = university;
      existingUser.role = role;

      let verificationToken = null;
      if (isEmailVerificationRequired) {
        verificationToken = generateEmailVerificationToken();
        existingUser.emailVerificationTokenHash = hashVerificationToken(verificationToken);
        existingUser.emailVerificationTokenExpiresAt = getEmailVerificationExpiry();
        existingUser.emailVerified = false;
      } else {
        existingUser.emailVerified = true;
        existingUser.emailVerificationTokenHash = undefined;
        existingUser.emailVerificationTokenExpiresAt = undefined;
      }

      await existingUser.save();

      if (isEmailVerificationRequired && verificationToken) {
        await sendVerificationEmail({
          to: existingUser.email,
          name: existingUser.name,
          token: verificationToken,
          appUrl: getRequestAppUrl(req),
        });
      }

      return res.status(200).json({
        requiresEmailVerification: isEmailVerificationRequired,
        message: isEmailVerificationRequired
          ? 'Verification email sent. Please verify your email before signing in.'
          : 'Account created successfully.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = isEmailVerificationRequired ? generateEmailVerificationToken() : null;
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      university,
      role,
      emailVerified: !isEmailVerificationRequired,
      emailVerificationTokenHash: verificationToken ? hashVerificationToken(verificationToken) : undefined,
      emailVerificationTokenExpiresAt: verificationToken ? getEmailVerificationExpiry() : undefined,
    });

    if (isEmailVerificationRequired) {
      try {
        await sendVerificationEmail({
          to: user.email,
          name: user.name,
          token: verificationToken,
          appUrl: getRequestAppUrl(req),
        });
      } catch (error) {
        await User.findByIdAndDelete(user.id);
        throw error;
      }

      return res.status(201).json({
        requiresEmailVerification: true,
        message: 'Account created. Please verify your email before signing in.',
      });
    }

    return res.status(201).json({
      requiresEmailVerification: false,
      message: 'Account created successfully.',
    });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to create account.',
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (isEmailVerificationRequired && !user.emailVerified) {
      return res.status(403).json({
        message: 'Please verify your email before signing in.',
        requiresEmailVerification: true,
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to sign in.' });
  }
});

router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'Verification token is required.' });
    }

    const tokenHash = hashVerificationToken(token);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationTokenExpiresAt: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationTokenExpiresAt');

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification link.' });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationTokenExpiresAt = undefined;
    await user.save();

    const authToken = signToken(user);
    return res.json({
      message: 'Email verified successfully.',
      token: authToken,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to verify email.' });
  }
});

router.post('/resend-verification', async (req, res) => {
  try {
    if (!isEmailVerificationRequired) {
      return res.status(400).json({ message: 'Email verification is disabled.' });
    }

    if (!canSendVerificationEmail()) {
      return res.status(503).json({
        message:
          'Email verification is enabled but SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, and APP_URL in backend/.env.',
      });
    }

    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+emailVerificationTokenHash +emailVerificationTokenExpiresAt'
    );
    if (!user) {
      return res.status(404).json({ message: 'No account found for this email.' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ message: 'This email is already verified.' });
    }

    const verificationToken = generateEmailVerificationToken();
    user.emailVerificationTokenHash = hashVerificationToken(verificationToken);
    user.emailVerificationTokenExpiresAt = getEmailVerificationExpiry();
    await user.save();

    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      token: verificationToken,
      appUrl: getRequestAppUrl(req),
    });

    return res.json({ message: 'Verification email sent.' });
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to resend verification email.',
    });
  }
});

router.get('/me', authenticate, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

export default router;

// Add this before the export default router line
// Update Profile Endpoint
router.put('/update-profile', authenticate, async (req, res) => {
  try {
    const { name, department } = req.body;
    const userId = req.user.id;

    // Validate input
    if (name && typeof name !== 'string') {
      return res.status(400).json({ message: 'Name must be a string.' });
    }

    if (department && typeof department !== 'string') {
      return res.status(400).json({ message: 'Department must be a string.' });
    }

    if (name && !name.trim()) {
      return res.status(400).json({ message: 'Name cannot be empty.' });
    }

    // Update user profile
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (department !== undefined) updateData.department = department.trim() || null;

    const user = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({
      message: 'Profile updated successfully.',
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to update profile.',
    });
  }
});
