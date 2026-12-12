import { Router, type NextFunction, type Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { BookingService } from '../services/bookingService.js';
import { parsePositiveIntParam } from '../validators/schemas.js';

export function createBookingRouter(
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.getUserBookings(req.user!.sub);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookingId = parsePositiveIntParam(String(req.params.id), 'booking ID');
      const result = bookingService.cancelBooking(req.user!.sub, bookingId);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
