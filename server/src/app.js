import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import qrRoutes from './modules/qr/qrRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import authRoutes from './routes/authRoutes.js';
import campusInfoRoutes from './routes/campusInfoRoutes.js';
import classroomRoutes from './routes/classroomRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import lostFoundRoutes from './routes/lostFoundRoutes.js';
import { AppError } from './utils/AppError.js';

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = origin.trim().replace(/\/+$/, '');
    if (env.allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new AppError('Origin not allowed by CORS policy.', 403));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 204,
};

export function createApp() {
  const app = express();
  const corsMiddleware = cors(corsOptions);

  // Execute CORS before Helmet, static assets, routes, auth middleware, and error handlers
  app.use(corsMiddleware);
  app.options('*', corsMiddleware);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.storageProvider === 'local') {
    app.use('/uploads', express.static(env.uploadDir));
  }

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'CampusConnect AI API',
      status: 'running',
      healthCheck: '/api/health',
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/lost-found', lostFoundRoutes);
  app.use('/api/campus-info', campusInfoRoutes);
  app.use('/api/classrooms', classroomRoutes);
  app.use('/api/qr', qrRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
