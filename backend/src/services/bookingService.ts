import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';
import type {
  BookingRecord,
  BookingRepository,
  BookingWithEvent
} from '../repositories/bookingRepository.js';
import type { EventRecord, EventRepository } from '../repositories/eventRepository.js';

export interface BookingActionResult {
  booking: BookingRecord;
  event: EventRecord;
}

export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository
  ) {}

  bookTickets(userId: number, eventId: number, tickets: number): BookingActionResult {
    return runInTransaction(this.db, () => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError(
          'Cannot book tickets for an event that has already started or passed',
          'EVENT_PAST'
        );
      }

      if (tickets > event.seatsAvailable) {
        throw new ConflictError(
          event.seatsAvailable === 0
            ? 'This event is sold out'
            : `Only ${event.seatsAvailable} seat(s) available for this event`,
          'INSUFFICIENT_SEATS'
        );
      }

      const updatedEvent = this.events.adjustSeats(eventId, -tickets);
      if (!updatedEvent) {
        throw new ConflictError('Insufficient seats available', 'INSUFFICIENT_SEATS');
      }

      const unitPrice = event.ticketPrice;
      const totalPrice = Number((unitPrice * tickets).toFixed(2));
      const bookedAt = new Date().toISOString();
      const bookingCode = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      const booking = this.bookings.create({
        bookingCode,
        userId,
        eventId,
        tickets,
        unitPrice,
        totalPrice,
        bookedAt
      });

      return { booking, event: updatedEvent };
    });
  }

  addSeats(eventId: number, seats: number): EventRecord {
    return runInTransaction(this.db, () => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      const updatedEvent = this.events.adjustSeats(eventId, seats);
      if (!updatedEvent) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }
      return updatedEvent;
    });
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookings.findByUserId(userId);
  }

  cancelBooking(userId: number, bookingId: number): BookingActionResult {
    return runInTransaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError(
          'You are not authorized to cancel another user’s booking',
          'BOOKING_FORBIDDEN'
        );
      }

      if (booking.status === 'cancelled') {
        throw new ConflictError(
          'This booking has already been cancelled',
          'ALREADY_CANCELLED'
        );
      }

      const event = this.events.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError(
          'Cannot cancel a booking after the event has already started',
          'EVENT_STARTED'
        );
      }

      const cancelledAt = new Date().toISOString();
      const updatedBooking = this.bookings.markCancelled(bookingId, cancelledAt);
      if (!updatedBooking) {
        throw new ConflictError(
          'This booking has already been cancelled',
          'ALREADY_CANCELLED'
        );
      }

      const updatedEvent = this.events.adjustSeats(booking.eventId, booking.tickets);
      if (!updatedEvent) {
        throw new NotFoundError('Associated event not found', 'EVENT_NOT_FOUND');
      }

      return { booking: updatedBooking, event: updatedEvent };
    });
  }
}
