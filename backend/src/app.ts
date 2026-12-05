import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { adminRouter } from './routes/admin/index.js';
import { lookupsRouter } from './routes/lookups.js';
import { mediaRouter } from './routes/media.js';
import { memberRouter } from './routes/member/index.js';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.NODE_ENV === 'test' ? 10000 : 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
  });
  app.use(limiter);

  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, service: 'parinay-backend' });
  });

  app.use('/api/v1/member', memberRouter);
  app.use('/api/v1/lookups', lookupsRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/media', mediaRouter);

  app.use(errorHandler);

  return app;
}

export const app = createApp();
