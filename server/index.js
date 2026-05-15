// server/index.js
const path = require('path');

// 1) Load root .env
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
// 2) Load server/.env as fallback
require('dotenv').config({ path: path.join(__dirname, '.env') });

const fs = require('fs');

function mask(v) {
  if (!v || v.length < 6) return v ? '***' : '(empty)';
  return v.slice(0, 4) + '***' + v.slice(-2);
}

const ROOT_ENV = path.join(__dirname, '..', '.env');
const SERVER_ENV = path.join(__dirname, '.env');

console.log('[ENV PATHS]', {
  ROOT_ENV,
  SERVER_ENV,
  rootExists: fs.existsSync(ROOT_ENV),
  serverExists: fs.existsSync(SERVER_ENV),
});

console.log('[ENV CHECK] Cloudinary Cloud Name:', process.env.CLOUDINARY_CLOUD_NAME ? 'Loaded' : 'Not Set');
console.log('[ENV CHECK] Cloudinary API Key:', process.env.CLOUDINARY_API_KEY ? mask(process.env.CLOUDINARY_API_KEY) : 'Not Set');
console.log('[ENV CHECK] Cloudinary API Secret:', process.env.CLOUDINARY_API_SECRET ? mask(process.env.CLOUDINARY_API_SECRET) : 'Not Set');
console.log('[ENV CHECK]', 'KEY_ID:', mask(process.env.RAZORPAY_KEY_ID || ''), 'KEY_SECRET:', mask(process.env.RAZORPAY_KEY_SECRET || ''), 'CURRENCY:', process.env.RAZORPAY_CURRENCY || '(empty)');
console.log('[ENV CHECK] Twilio - SID:', process.env.TWILIO_ACCOUNT_SID ? '✅ ' + mask(process.env.TWILIO_ACCOUNT_SID) : '❌ Not set');
console.log('[ENV CHECK] Twilio - Token:', process.env.TWILIO_AUTH_TOKEN ? '✅ ' + mask(process.env.TWILIO_AUTH_TOKEN) : '❌ Not set');
console.log('[ENV CHECK] Twilio - Phone:', process.env.TWILIO_PHONE_NUMBER || '❌ Not set');
console.log('[ENV CHECK] Shiprocket - Email:', process.env.SHIPROCKET_API_EMAIL ? '✅ Set' : '❌ Not set');
console.log('[ENV CHECK] Shiprocket - Password:', process.env.SHIPROCKET_API_PASSWORD ? '✅ Set' : '❌ Not set');
console.log('[ENV CHECK] Shiprocket - Pickup Pincode:', process.env.SHIPROCKET_PICKUP_PINCODE || '❌ Not set (using default: 110001)');
console.log('[ENV CHECK] Shiprocket - Pickup Location:', process.env.SHIPROCKET_PICKUP_LOCATION || '❌ Not set (using default: Primary)');
console.log('[CWD]', process.cwd());

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const ordersRoutes = require('./routes/orders');
const categoriesRoutes = require('./routes/categories');
const wishlistRoutes = require('./routes/wishlist');
const reviewsRoutes = require('./routes/reviews');
const settingsRoutes = require('./routes/settings');
const uploadsRoutes = require('./routes/uploads');
const adminRoutes = require('./routes/admin');
const supportRoutes = require('./routes/support');
const invoicesRoutes = require('./routes/invoices');
const inquiryRoutes = require('./routes/inquiry');
const couponsRoutes = require('./routes/coupons');
const paymentRoutes = require('./routes/payment');
const trackingRoutes = require('./routes/tracking');
const shippingRoutes = require('./routes/shipping');
const shippingPolicyRoutes = require('./routes/shippingPolicy');
const privacyPolicyRoutes = require('./routes/privacyPolicy');
const returnPolicyRoutes = require('./routes/returnPolicy');
const termsOfServiceRoutes = require('./routes/termsOfService');
const influencerDataRoutes = require('./routes/influencerData');
const seoRoutes = require('./routes/seo');
const influencerImageRoutes = require('./routes/influencerImage');
const faqsRoutes = require('./routes/faqs');
const pincodeRoutes = require('./routes/pincode');

const app = express();
const PORT = process.env.PORT || 5001;

/* --------------------------- REQUEST LOGGER --------------------------- */
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

/* -------------------------------- CORS -------------------------------- */
const corsOptions = {
  origin: ['http://localhost:8080', 'http://localhost:3000', 'http://127.0.0.1:8080', 'https://uni10.in', 'https://www.uni10.in'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

/* -------------------------- CORE MIDDLEWARES -------------------------- */
app.use(cookieParser());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

/* ----------------------- STATIC: UPLOADED FILES ----------------------- */
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => {
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
  }
}));

/* -------------------- STATIC: VITE CLIENT BUILD ----------------------- */
// Serve built assets (JS, CSS, images) but NOT as a fallback for HTML routes.
// index: false prevents Express from auto-serving index.html for unknown paths —
// we handle that ourselves below so the SW never gets a wrong MIME type.
app.use(express.static(path.join(__dirname, '..', 'dist'), {
  index: false,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    } else if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=UTF-8');
    } else if (filePath.endsWith('.mjs')) {
      res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    }
  }
}));

/* -------------------------------- API ROUTES -------------------------- */
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/inquiry', inquiryRoutes);
app.use('/api/coupons', couponsRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/shipping-policy', shippingPolicyRoutes);
app.use('/api/privacy-policy', privacyPolicyRoutes);
app.use('/api/terms-of-service', termsOfServiceRoutes);
app.use('/api/return-policy', returnPolicyRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api', influencerDataRoutes);
app.use('/api', influencerImageRoutes);
app.use('/api/faqs', faqsRoutes);
app.use('/api/pincode', pincodeRoutes);

// Debug env endpoint
app.get('/api/_debug/env', (_req, res) => {
  res.json({
    ok: true,
    data: {
      RZP_KEY_ID: mask(process.env.RAZORPAY_KEY_ID || ''),
      RZP_KEY_SECRET: mask(process.env.RAZORPAY_KEY_SECRET || ''),
      RZP_CURRENCY: process.env.RAZORPAY_CURRENCY || '(empty)',
      MONGODB_URI_EXISTS: !!process.env.MONGODB_URI,
      JWT_SECRET: mask(process.env.JWT_SECRET || ''),
    },
  });
});

/* ---------------- SEO META INJECTION (product pages only) ------------- */
const { seoMetaInjectionMiddleware } = require('./middleware/seoMetaInjection');
app.use(seoMetaInjectionMiddleware);

/* =================== SPA CATCH-ALL — MUST BE LAST ==================== */
// Every non-API, non-asset request gets index.html with correct MIME type.
// This is what fixes /admin and /dashboard direct navigation.
app.get('*', (req, res) => {
  // Skip API routes (belt-and-suspenders guard)
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ ok: false, message: 'API route not found' });
  }

  // If SEO middleware already built HTML for this route (e.g. /products/:slug), send it
  if (res.locals.seoHtml) {
    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    return res.send(res.locals.seoHtml);
  }

  // All other frontend routes (/admin, /dashboard, /shop, etc.) → index.html
  res.setHeader('Content-Type', 'text/html; charset=UTF-8');
  res.sendFile(path.resolve(__dirname, '..', 'dist', 'index.html'));
});

/* ----------------------- GLOBAL ERROR HANDLER ------------------------- */
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR HANDLER]', err);
  if (res.headersSent) return next(err);
  res.status(err.statusCode || 500).json({
    ok: false,
    message: err.message || 'An unexpected error occurred',
  });
});

/* -------------------------------- START ------------------------------- */
async function start() {
  const uri = process.env.MONGODB_URI;
  console.log('[MONGODB_URI]', uri ? 'Loaded' : 'Not Set');

  if (!uri) {
    console.warn('MONGODB_URI not set; starting without DB.');
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
    return;
  }

  try {
    await mongoose.connect(uri, { dbName: 'UNI10' });
    console.log('Connected to MongoDB (UNI10)');

    // Seed base users (idempotent)
    try {
      const User = require('./models/User');
      const bcrypt = require('bcryptjs');
      const seeds = [
        { name: 'UNI10 Admin', email: 'uni10@gmail.com', password: '12345678', role: 'admin' },
        { name: 'Sachin', email: 'sachin@gmail.com', password: '123456', role: 'user' },
      ];
      for (const s of seeds) {
        const email = s.email.toLowerCase();
        const existing = await User.findOne({ email });
        if (!existing) {
          const hash = await bcrypt.hash(s.password, 10);
          await User.create({ name: s.name, email, passwordHash: hash, role: s.role });
          console.log(`${s.role} user created: ${email}`);
        } else {
          if (s.role === 'admin' && existing.role !== 'admin') {
            existing.role = 'admin';
            await existing.save();
            console.log(`Promoted to admin: ${email}`);
          } else {
            console.log(`${s.role} already exists: ${email}`);
          }
        }
      }
    } catch (e) {
      console.error('Failed to seed users', e);
    }

    // Seed default feature rows
    try {
      const SiteSetting = require('./models/SiteSetting');
      let settings = await SiteSetting.findOne();
      if (!settings) {
        await SiteSetting.create({
          home: {
            featureRows: [
              { key: 'tshirts', title: 'T-SHIRTS', link: '/collection/t-shirts', imageAlt: 'T-Shirts Collection' },
              { key: 'denims', title: 'DENIMS', link: '/collection/denims', imageAlt: 'Denims Collection' },
              { key: 'hoodies', title: 'HOODIES', link: '/collection/hoodies', imageAlt: 'Hoodies Collection' },
            ],
          },
        });
        console.log('Default feature rows created');
      } else if (!settings.home?.featureRows?.length) {
        settings.home = settings.home || {};
        settings.home.featureRows = [
          { key: 'tshirts', title: 'T-SHIRTS', link: '/collection/t-shirts', imageAlt: 'T-Shirts Collection' },
          { key: 'denims', title: 'DENIMS', link: '/collection/denims', imageAlt: 'Denims Collection' },
          { key: 'hoodies', title: 'HOODIES', link: '/collection/hoodies', imageAlt: 'Hoodies Collection' },
        ];
        await settings.save();
        console.log('Default feature rows added to existing settings');
      }
    } catch (e) {
      console.error('Failed to seed feature rows', e);
    }

    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    app.listen(PORT, () => console.log(`Server listening on port ${PORT} (without DB)`));
  }
}

start();