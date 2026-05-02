import crypto from 'crypto';
import nodemailer from 'nodemailer';

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

const readEmailConfig = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || user;

  return { host, port, user, pass, from };
};

const normalizeBaseUrl = (url) => {
  if (!url) return null;
  return String(url).replace(/\/+$/, '');
};

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const getAppUrl = (preferredAppUrl) => {
  const preferred = normalizeBaseUrl(preferredAppUrl);
  if (preferred && isValidHttpUrl(preferred)) return preferred;

  const appUrl = normalizeBaseUrl(process.env.APP_URL);
  if (appUrl && isValidHttpUrl(appUrl)) return appUrl;

  const firstFrontendOrigin = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => normalizeBaseUrl(origin))
    .find(Boolean);

  return firstFrontendOrigin || 'http://localhost:5173';
};

const requireEmailConfig = () => {
  const { host, port, user, pass, from } = readEmailConfig();

  if (!host || !port || !user || !pass || !from) {
    throw new Error(
      'SMTP configuration is incomplete. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in backend/.env.'
    );
  }

  return { host, port, user, pass, from };
};

export const isEmailServiceConfigured = () => {
  const { host, port, user, pass, from } = readEmailConfig();
  return Boolean(host && port && user && pass && from);
};

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const config = requireEmailConfig();
  cachedTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  return cachedTransporter;
};

export const generateEmailVerificationToken = () => crypto.randomBytes(32).toString('hex');

export const hashVerificationToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const getEmailVerificationExpiry = () => new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);

export const sendVerificationEmail = async ({ to, name, token, appUrl }) => {
  const { from } = requireEmailConfig();
  const baseAppUrl = getAppUrl(appUrl);
  const verifyUrl = `${baseAppUrl}/verify-email?token=${encodeURIComponent(token)}`;

  const transporter = getTransporter();
  await transporter.sendMail({
    from,
    to,
    subject: 'Verify your EasyMeals account',
    text: `Hello ${name}, verify your EasyMeals account: ${verifyUrl}`,
    html: `<p>Hello ${name},</p><p>Click the button below to verify your EasyMeals account:</p><p><a href="${verifyUrl}" style="display:inline-block;padding:10px 16px;background:#1f3a8a;color:#ffffff;text-decoration:none;border-radius:6px;">Verify Email</a></p><p>If the button does not work, use this link:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>This link expires in 24 hours.</p>`,
  });
};
