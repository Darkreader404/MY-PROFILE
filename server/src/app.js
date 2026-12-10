import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProfileStore } from './profileStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

/**
 * Builds the Express application with REST API endpoints for the developer
 * profile and optional static asset delivery for production builds.
 *
 * @param {object} [options]
 * @param {ReturnType<typeof createProfileStore>} [options.store]
 * @param {string} [options.clientDistDir]
 * @param {boolean} [options.serveStatic]
 */
export function createApp({
  store = createProfileStore(),
  clientDistDir = DEFAULT_CLIENT_DIST,
  serveStatic = process.env.NODE_ENV === 'production',
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    helmet({
      // Allow Vite dev/inline FOUC theme script while retaining standard headers.
      contentSecurityPolicy: false,
    })
  );
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '64kb' }));

  const api = express.Router();

  api.get('/health', (_req, res) => {
    const mem = process.memoryUsage();
    res.json({
      ok: true,
      service: 'geo-portfolio-api',
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      timestamp: new Date().toISOString(),
    });
  });

  api.get('/bundle', async (_req, res, next) => {
    try {
      const bundle = await store.getBundle();
      res.json(bundle);
    } catch (error) {
      next(error);
    }
  });

  api.get('/profile', async (_req, res, next) => {
    try {
      const summary = await store.getProfileSummary();
      res.json(summary);
    } catch (error) {
      next(error);
    }
  });

  api.get('/projects', async (req, res, next) => {
    try {
      const { tag, featured, q } = req.query;
      const result = await store.getProjects({ tag, featured, q });
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  api.get('/projects/:slug', async (req, res, next) => {
    try {
      const project = await store.getProjectBySlug(req.params.slug);
      if (!project) {
        return res.status(404).json({
          error: 'Project not found',
          slug: req.params.slug,
        });
      }
      return res.json(project);
    } catch (error) {
      return next(error);
    }
  });

  api.get('/skills', async (req, res, next) => {
    try {
      const { category } = req.query;
      const result = await store.getSkills({ category });
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  api.get('/experience', async (_req, res, next) => {
    try {
      const result = await store.getExperience();
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  api.use((req, res) => {
    res.status(404).json({
      error: 'API route not found',
      method: req.method,
      path: req.originalUrl,
    });
  });

  app.use('/api', api);

  if (serveStatic && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const status = Number.isInteger(err?.status) ? err.status : 500;
    res.status(status).json({
      error: status === 500 ? 'Internal server error' : err.message,
    });
  });

  return app;
}
