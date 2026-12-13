import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import incidentRoutes from './routes/incidents.js';
import reliefRoutes from './routes/relief.js';
import adminRoutes from './routes/admin.js';
import { startExpiryScheduler } from './services/expiry.js';
import { isDatabaseUnavailable, sendApiError } from './services/apiErrors.js';

const app = express();
const port = Number(process.env.PORT || 5000);
const origins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
if (
  process.env.NODE_ENV === 'production' &&
  (!process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32)
) {
  throw new Error(
    'ADMIN_SESSION_SECRET must be configured with at least 32 characters in production.',
  );
}
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
        objectSrc: ["'none'"],
      },
    },
  }),
);
app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.set('X-Request-ID', req.requestId);
  next();
});
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && !origins.includes(origin))
    return sendApiError(req, res, 403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.');
  next();
});
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || origins.includes(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
);
app.use(express.json({ limit: '20kb', strict: true }));
app.use(express.urlencoded({ extended: false, limit: '10kb', parameterLimit: 20 }));
app.use(cookieParser());
app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    service: 'floodready-api',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  }),
);
app.get('/api/ready', (req, res) => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db)
    return sendApiError(
      req,
      res,
      503,
      'DATABASE_UNAVAILABLE',
      'The service is temporarily unavailable. Please try again shortly.',
    );
  res.json({ status: 'ready', service: 'floodready-api' });
});
app.get('/api/sources', (req, res) =>
  res.json({
    items: [
      {
        name: 'Disaster Management Centre (DMC)',
        url: process.env.DMC_URL || 'https://www.dmc.gov.lk/',
        description:
          'Check current official disaster management and warning information. Verify the source and issue time.',
      },
      {
        name: 'Irrigation Department',
        url: 'https://www.irrigation.gov.lk/',
        description:
          'Use the official department website for current water and flood information where published.',
      },
      {
        name: 'National Building Research Organisation (NBRO)',
        url: 'https://www.nbro.gov.lk/',
        description:
          'Use official NBRO channels for landslide-related information where published.',
      },
    ],
    liveIntegration: false,
    notice:
      'These are external links, not a live alert feed. FloodReady does not certify, relay or replace official warnings.',
  }),
);
app.use('/api/incidents', incidentRoutes);
app.use('/api/relief', reliefRoutes);
app.use('/api/admin', adminRoutes);
app.use((req, res) => sendApiError(req, res, 404, 'NOT_FOUND', 'Endpoint not found.'));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err?.type === 'entity.parse.failed')
    return sendApiError(req, res, 400, 'INVALID_JSON', 'The request body contains invalid JSON.');
  if (err?.type === 'entity.too.large')
    return sendApiError(req, res, 413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  if (err?.type === 'encoding.unsupported')
    return sendApiError(
      req,
      res,
      415,
      'UNSUPPORTED_ENCODING',
      'The request encoding is not supported.',
    );
  if (err?.name === 'ValidationError')
    return sendApiError(
      req,
      res,
      400,
      'VALIDATION_ERROR',
      'The submitted data did not pass validation.',
      Object.values(err.errors || {}).map((field) => ({
        path: field.path,
        message: field.message,
      })),
    );
  if (err?.name === 'CastError')
    return sendApiError(req, res, 400, 'INVALID_ID', 'The identifier is invalid.');
  if (isDatabaseUnavailable(err))
    return sendApiError(
      req,
      res,
      503,
      'DATABASE_UNAVAILABLE',
      'The service is temporarily unavailable. Please try again shortly.',
    );
  console.error(
    JSON.stringify({
      level: 'error',
      requestId: req.requestId,
      path: req.path,
      method: req.method,
      message: err?.message || 'Unknown server error',
    }),
  );
  sendApiError(req, res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred. Please try again.');
});
let server;
async function start() {
  server = app.listen(port, () =>
    console.log(`FloodReady API listening on http://localhost:${port}`),
  );
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not configured; database-backed routes will remain unavailable.');
    return;
  }
  while (mongoose.connection.readyState !== 1) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    } catch (error) {
      console.error(
        `MongoDB connection unavailable (${error?.name || 'unknown error'}); retrying in 5 seconds.`,
      );
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  startExpiryScheduler();
}
if (process.env.NODE_ENV !== 'test')
  start().catch((err) => {
    console.error(`Startup failed: ${err.message}`);
    process.exit(1);
  });
export { app };
