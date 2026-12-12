import type { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { createAuthenticateMiddleware } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';

export interface CreateAppOptions {
  jwtSecret?: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
}

export function createApp(db: DatabaseSync, options: CreateAppOptions = {}): Express {
  const app = express();
  const jwtSecret = options.jwtSecret ?? process.env.JWT_SECRET ?? 'dev-stagepass-jwt-secret';
  const jwtExpiresIn = options.jwtExpiresIn ?? '24h';

  app.use(helmet());
  app.use(
    cors({
      origin: options.corsOrigin ?? process.env.CORS_ORIGIN ?? '*',
      credentials: true
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const bookingRepo = new BookingRepository(db);

  const authService = new AuthService(userRepo, jwtSecret, jwtExpiresIn);
  const eventService = new EventService(eventRepo);
  const bookingService = new BookingService(db, bookingRepo, eventRepo);
  const authenticate = createAuthenticateMiddleware(authService);

  app.use('/api/auth', createAuthRouter(authService, authenticate));
  app.use('/api/events', createEventRouter(eventService, bookingService, authenticate));
  app.use('/api/bookings', createBookingRouter(bookingService, authenticate));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);

  return app;
}
