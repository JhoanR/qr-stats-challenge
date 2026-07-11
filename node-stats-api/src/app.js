import express from 'express';
import { config } from './config.js';
import { authMiddleware } from './middleware/auth.js';
import { statsRouter } from './routes/stats.js';

// Builds the Express app without starting it, so tests can mount it on an
// ephemeral port. index.js adds the listen() call.
export function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'node-stats-api' });
  });

  app.use('/api/v1/stats', authMiddleware(config.jwtSecret), statsRouter);

  // Centralized error handler. Express 5 forwards both sync throws and rejected
  // async handlers here automatically.
  app.use((err, req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({ error: err.message || 'internal server error' });
  });

  return app;
}
