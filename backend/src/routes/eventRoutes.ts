import { Router, type NextFunction, type Response } from 'express';
import { requireAdmin, type AuthenticatedRequest } from '../middleware/auth.js';
import type { BookingService } from '../services/bookingService.js';
import type { EventService } from '../services/eventService.js';
import {
  addSeatsSchema,
  bookTicketsSchema,
  createEventSchema,
  normalizeEventPayload,
  parsePositiveIntParam,
  parseSchema,
  searchEventsSchema,
  updateEventSchema
} from '../validators/schemas.js';

export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  // All event routes require JWT authentication
  router.use(authenticate);

  router.get('/', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true';
      const events = eventService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/search', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const filters = parseSchema(searchEventsSchema, req.query);
      const events = eventService.searchEvents(filters);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntParam(String(req.params.id), 'event ID');
      const event = eventService.getById(id);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const normalized = normalizeEventPayload(req.body);
      const input = parseSchema(createEventSchema, normalized);
      const event = eventService.createEvent(input);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const id = parsePositiveIntParam(String(req.params.id), 'event ID');
      const normalized = normalizeEventPayload(req.body);
      const definedFields = Object.fromEntries(
        Object.entries(normalized).filter(([, value]) => value !== undefined)
      );
      const input = parseSchema(updateEventSchema, definedFields);
      const event = eventService.updateEvent(id, input);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete(
    '/:id',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const id = parsePositiveIntParam(String(req.params.id), 'event ID');
        eventService.deleteEvent(id);
        res.status(200).json({ message: 'Event deleted successfully', id });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post('/:id/book', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const eventId = parsePositiveIntParam(String(req.params.id), 'event ID');
      const { tickets } = parseSchema(bookTicketsSchema, req.body);
      const result = bookingService.bookTickets(req.user!.sub, eventId, tickets);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const eventId = parsePositiveIntParam(String(req.params.id), 'event ID');
        const { seats } = parseSchema(addSeatsSchema, req.body);
        const event = bookingService.addSeats(eventId, seats);
        res.status(200).json({ event });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
