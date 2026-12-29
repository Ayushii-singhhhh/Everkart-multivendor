import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import crypto from 'crypto';
import { UPLOADS_DIR, parseUpload } from './middlewares/upload.middleware.js';
import { authVendor, authAdmin } from './middlewares/auth.middleware.js';
import { find, insert, findOne, updateById } from './db/store.js';
import { ok, fail } from './utils/helpers.js';

import catalogPublicRoutes from './routes/catalog.public.routes.js';
import luxuryPublicRoutes from './routes/luxury.public.routes.js';
import influencerPublicRoutes from './routes/influencer.public.routes.js';
import userRoutes from './routes/user.routes.js';
import vendorRoutes, { handleVendorKycSubmit } from './routes/vendor.routes.js';
import influencerRoutes from './routes/influencer.routes.js';
import adminRoutes from './routes/admin.routes.js';
import subadminRoutes from './routes/subadmin.routes.js';
import notificationRoutes from './routes/notification.routes.js';

const app = express();

// CORS configuration
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(null, true); // Allow dev origins gracefully
    },
    credentials: true,
  })
);

app.use(morgan('dev'));

// Raw body for Razorpay webhook BEFORE json parser
app.post('/api/razorpay/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'vendora_webhook_secret';
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});
    if (signature) {
      const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
      if (expected !== signature && process.env.NODE_ENV === 'production') {
        return fail(res, 'Invalid webhook signature', 400);
      }
    }
    const payload = JSON.parse(rawBody || '{}');
    const rzpOrderId = payload?.payload?.payment?.entity?.order_id;
    if (rzpOrderId) {
      const order = findOne('orders', (o) => o.razorpayOrderId === rzpOrderId);
      if (order) {
        updateById('orders', order._id, {
          paymentStatus: 'paid',
          status: 'placed',
          paidAt: new Date().toISOString(),
        });
      }
    }
    return ok(res, { received: true }, 'Webhook processed');
  } catch (err) {
    return fail(res, err.message || 'Webhook error', 400);
  }
});

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Static uploads
app.use('/uploads', express.static(UPLOADS_DIR));

// Application-level health & OAuth helper routes
app.get('/', (_req, res) => {
  res.status(200).send('API Running');
});

app.get('/api/health', (_req, res) => {
  return ok(res, { status: 'ok', timestamp: new Date().toISOString() }, 'API Running');
});

app.get('/api/instagram/success', (req, res) => {
  res.status(200).send(`
    <html><body style="font-family:sans-serif;padding:24px;">
      <h2>Instagram OAuth Callback</h2>
      <pre>${JSON.stringify(req.query, null, 2)}</pre>
    </body></html>
  `);
});

// Special top-level routes from API docs & frontend
app.patch('/api/update-vendor/kyc', authVendor, parseUpload, handleVendorKycSubmit);

app.get('/api/commissions', authAdmin, (_req, res) => {
  return ok(res, find('commissions'), 'Commissions fetched');
});

app.post('/api/commissions', authAdmin, (req, res) => {
  const c = insert('commissions', req.body || {});
  return ok(res, c, 'Commission created', 201);
});

// Role & Public Route Mounts (exact /api prefixes)
app.use('/api/luxury', luxuryPublicRoutes);
app.use('/api/influencers', influencerPublicRoutes);
app.use('/api/user', userRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/influencer', influencerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/subadmin', subadminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api', catalogPublicRoutes);

// 404 handler
app.use((req, res) => {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  return fail(res, err.message || 'Internal Server Error', err.status || 500);
});

export default app;
