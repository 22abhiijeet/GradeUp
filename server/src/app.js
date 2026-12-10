import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/limits.js';
import { csrfGuard } from './middleware/auth.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import contributorRoutes from './routes/contributor.js';
import adminRoutes from './routes/admin.js';
import calculatorRoutes from './routes/calculator.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  // files are served by the API to a separately hosted front end, so allow cross-origin embedding of responses
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin: (origin, cb) => (!origin || env.clientUrls.includes(origin) ? cb(null, true) : cb(null, false)),
    credentials: true,
  }));
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/api', apiLimiter, csrfGuard);
  app.use('/api/auth', authRoutes);
  app.use('/api/contributor', contributorRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/calculator', calculatorRoutes);
  app.use('/api', publicRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}