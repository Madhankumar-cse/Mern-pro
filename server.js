import fs from 'fs';
import path from 'path';
import express from 'express';
import { connectDB, disconnectDB } from './backend/config/db.js';
import { env } from './backend/config/env.js';
import { UPLOADS_DIR } from './backend/middleware/upload.js';
import { errorHandler } from './backend/middleware/errorHandler.js';

import authRoutes from './backend/routes/authRoutes.js';
import complaintRoutes from './backend/routes/complaintRoutes.js';
import userRoutes from './backend/routes/userRoutes.js';
import departmentRoutes from './backend/routes/departmentRoutes.js';
import notificationRoutes from './backend/routes/notificationRoutes.js';
import analyticsRoutes from './backend/routes/analyticsRoutes.js';

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Safe static serving for user-uploaded images with path confinement
app.get('/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return res.status(400).json({ message: 'Invalid file name.' });
  }
  const resolvedPath = path.resolve(UPLOADS_DIR, filename);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    return res.status(403).json({ message: 'Forbidden path.' });
  }
  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ message: 'Image not found.' });
  }
  res.sendFile(resolvedPath);
});

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'mongodb', timestamp: new Date().toISOString() });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/users', userRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

// Centralized API error handler
app.use(errorHandler);

async function startServer() {
  await connectDB();

  if (env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[CampusCare] Server running on http://0.0.0.0:${env.PORT}`);
  });

  const gracefulShutdown = async () => {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}

startServer().catch((err) => {
  console.error('[CampusCare] Fatal startup error:', err);
  process.exit(1);
});
