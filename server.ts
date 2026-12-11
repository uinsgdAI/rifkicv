import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { getRequestListener } from '@hono/node-server';
import { createServer as createViteServer } from 'vite';
import 'dotenv/config';
import { createApiApp } from './worker/app';
import { bootstrapLocalDatabase, createLocalMediaBucket } from './worker/local-adapter';
import type { WorkerEnv } from './worker/db-types';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const rootDir = process.cwd();
  const dbPath = path.join(rootDir, '.data', 'local.sqlite');
  const mediaDir = path.join(rootDir, '.data', 'media');
  const migrationsDir = path.join(rootDir, 'migrations');

  const db = bootstrapLocalDatabase(dbPath, migrationsDir);
  const media = createLocalMediaBucket(mediaDir);

  const workerEnv: WorkerEnv = {
    DB: db,
    MEDIA: media,
    TEAM_DOMAIN: process.env.TEAM_DOMAIN || '',
    POLICY_AUD: process.env.POLICY_AUD || '',
    ADMIN_EMAILS: process.env.ADMIN_EMAILS || 'rfkaryan@gmail.com',
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET || '',
    ADMIN_PASSCODE: process.env.ADMIN_PASSCODE || '',
  };

  const apiApp = createApiApp();
  const honoListener = getRequestListener((req) =>
    apiApp.fetch(req, workerEnv)
  );

  const app = express();
  app.set('trust proxy', 1);

  // Route all /api/* requests through Hono Worker API (preserve full /api/* path)
  app.use((req, res, next) => {
    if (req.url === '/api' || req.url.startsWith('/api/') || req.url.startsWith('/api?')) {
      void honoListener(req, res);
      return;
    }
    next();
  });

  // Add noindex header for /admin/* routes
  app.use('/admin', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(rootDir, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
