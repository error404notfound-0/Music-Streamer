import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';

import routes from './routes/index.js';
import { notFound, errorHandler } from './middlewares/error.js';

const app = express();

// Render/Vercel sit behind a proxy; needed for correct client IPs (rate limiting)
// and for `secure` cookies to be set.
app.set('trust proxy', 1);

/* ---------------------------- Security ----------------------------- */
app.use(
  helmet({
    // Audio/images are served from Cloudinary, so the default same-origin
    // resource policy would block them in the browser.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin(origin, cb) {
      // Allow non-browser clients (curl, Postman) which send no Origin.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true, // required for the refresh-token cookie
  })
);

// Broad ceiling; the auth routes apply their own tighter limit.
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

/* ----------------------------- Parsing ----------------------------- */
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(compression());

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

/* ------------------------- Static uploads -------------------------- */
// Only used by the local-disk fallback when Cloudinary isn't configured.
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads'), { maxAge: '7d' }));

/* ------------------------------ API -------------------------------- */
app.get('/', (_req, res) =>
  res.json({ name: 'Music Stream API', version: '1.0.0', docs: '/api/health' })
);
app.use('/api', routes);

/* --------------------------- Error handling ------------------------ */
app.use(notFound);
app.use(errorHandler);

export default app;
