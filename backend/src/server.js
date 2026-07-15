import dotenv from 'dotenv';
dotenv.config(); // must run before anything reads process.env

import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { isCloudinaryEnabled } from './config/cloudinary.js';

const PORT = process.env.PORT || 5000;

/** Fail fast at boot rather than at the first request that needs a secret. */
const requireEnv = () => {
  const missing = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].filter(
    (k) => !process.env[k]
  );
  if (missing.length) {
    console.error(`[fatal] Missing env vars: ${missing.join(', ')}`);
    console.error('        Copy .env.example to .env and fill it in.');
    process.exit(1);
  }
};

const start = async () => {
  requireEnv();
  await connectDB();

  if (!isCloudinaryEnabled()) {
    console.warn('[media] Cloudinary not configured — using local disk (./uploads).');
  }

  const server = app.listen(PORT, () => {
    console.log(`[server] Listening on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  /** Drain connections and close the DB before exiting. */
  const shutdown = async (signal) => {
    console.log(`\n[server] ${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    // Don't hang forever if sockets refuse to close.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  ['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => shutdown(sig)));

  process.on('unhandledRejection', (err) => {
    console.error('[fatal] Unhandled rejection:', err);
    shutdown('unhandledRejection');
  });
};

start().catch((err) => {
  console.error('[fatal] Failed to start:', err.message);
  process.exit(1);
});
