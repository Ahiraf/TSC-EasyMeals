// Load environment variables - try dotenv for local dev, Vercel injects them in production
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env file from backend directory (parent of src) - for local development
const envPath = path.resolve(__dirname, '..', '.env');
dotenv.config({ path: envPath });

// NOW import other modules after env is loaded
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { connectDatabase } from './config/db.js';
import { seedDatabase } from './utils/seed.js';
import authRoutes from './routes/auth.js';
import foodRoutes from './routes/foods.js';
import orderRoutes from './routes/orders.js';
import eventOrderRoutes from './routes/eventOrders.js';
import bulkOrderRoutes from './routes/bulkOrders.js';
import galleryRoutes from './routes/gallery.js';
import adminRoutes from './routes/admin.js';
import facultyRoutes from './routes/faculty.js';
import paymentRoutes from './routes/payments.js';

// Debug logging
console.log('📁 Loading .env from:', envPath);
console.log('\n🔍 SSL Commerz Configuration:');
console.log('   SSLCOMMERZ_STORE_ID:', process.env.SSLCOMMERZ_STORE_ID || '❌ NOT SET');
console.log('   SSLCOMMERZ_STORE_PASSWORD:', process.env.SSLCOMMERZ_STORE_PASSWORD ? '✅ SET' : '❌ NOT SET');
console.log('   SSLCOMMERZ_IS_LIVE:', process.env.SSLCOMMERZ_IS_LIVE);
console.log('   BACKEND_URL:', process.env.BACKEND_URL);
console.log('');

const app = express();
const port = process.env.PORT || 5000;
const frontendOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isPrivateIpv4 = (hostname) => {
  const parts = hostname.split('.').map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return false;
  }

  const [a, b] = parts;
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a === 127
  );
};

const isDevLocalOrigin = (origin) => {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;

    const hostname = url.hostname.toLowerCase();
    if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '::1') return true;
    if (isPrivateIpv4(hostname)) return true;
    if (hostname.startsWith('fc') || hostname.startsWith('fd')) return true;
  } catch {
    return false;
  }

  return false;
};

const isAllowedOrigin = (origin) => {
  if (!origin) return true;

  if (frontendOrigins.includes(origin)) return true;

  if (process.env.NODE_ENV !== 'production') {
    return isDevLocalOrigin(origin);
  }

  return false;
};

// Apply CORS with custom error handling
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }

      // Still allow the request through (don't error) so payment callbacks work
      callback(null, true);
    },
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'EasyMeals backend is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/event-orders', eventOrderRoutes);
app.use('/api/bulk-orders', bulkOrderRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/payments', paymentRoutes);

app.use((err, _req, res, next) => {
  if (err?.message?.startsWith('CORS_BLOCKED:')) {
    return res.status(403).json({ message: err.message.replace('CORS_BLOCKED: ', '') });
  }
  return next(err);
});

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ message: 'Internal server error.' });
});

// Initialize database connection
let dbInitialized = false;
const initializeDatabase = async () => {
  if (dbInitialized) return;
  try {
    await connectDatabase();
    await seedDatabase();
    dbInitialized = true;
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};

// For local development, start the server
if (process.env.NODE_ENV !== 'production') {
  const startServer = async () => {
    try {
      await initializeDatabase();
      app.listen(port, () => {
        console.log(`\n🚀 Backend running on http://localhost:${port}`);
      });
    } catch (error) {
      console.error('Failed to start backend:', error);
      process.exit(1);
    }
  };
  startServer();
}

// For Vercel serverless, export the app and initialize on first request
export default async (req, res) => {
  await initializeDatabase();
  return app(req, res);
};
