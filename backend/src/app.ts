import cors from 'cors';
import express, { Express } from 'express';
import { getDatabaseStateLabel } from './config/database';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './modules/auth/auth.routes';
import bookingRoutes from './modules/bookings/booking.routes';
import eventRoutes from './modules/events/event.routes';

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: env.clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      database: getDatabaseStateLabel(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
