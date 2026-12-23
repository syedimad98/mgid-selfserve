import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { apiRateLimiter } from './middleware/rateLimitMiddleware.js';
import accountRoutes from './routes/accountRoutes.js';
import authRoutes from './routes/authRoutes.js';
import campaignRoutes from './routes/campaignRoutes.js';
import conversionRoutes from './routes/conversionRoutes.js';
import dictionaryRoutes from './routes/dictionaryRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import reportingRoutes from './routes/reportingRoutes.js';
import targetingRoutes from './routes/targetingRoutes.js';
import teaserRoutes from './routes/teaserRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
morgan.token('path-only', (req) => req.path);
app.use(morgan(env.NODE_ENV === 'production' ? ':remote-addr - :method :path-only :status :res[content-length] - :response-time ms' : ':method :path-only :status :response-time ms'));
app.use('/api', apiRateLimiter);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'AdBliss MGID Platform backend is healthy',
    data: {
      service: 'adbliss-mgid-backend',
      environment: env.NODE_ENV
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/teasers', teaserRoutes);
app.use('/api/targeting', targetingRoutes);
app.use('/api/conversions', conversionRoutes);
app.use('/api/reporting', reportingRoutes);
app.use('/api/dictionaries', dictionaryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
