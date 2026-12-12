import { z } from 'zod';
import { ValidationError } from '../errors/AppError.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required')
});

const isoDateTimeSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Valid ISO date and time is required')
  .transform((val) => new Date(val).toISOString());

export const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(40, 'Event code must be at most 40 characters'),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(150),
  category: z.string().trim().min(2, 'Category is required').max(60).toLowerCase(),
  description: z.string().trim().max(2000).optional().default(''),
  dateTime: isoDateTimeSchema,
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ invalid_type_error: 'Seats available must be a whole number' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative')
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update'
  });

export const searchEventsSchema = z.object({
  q: z.string().trim().optional(),
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().toLowerCase().optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true')
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Ticket count is required',
      invalid_type_error: 'Ticket count must be a whole number'
    })
    .int('Ticket count must be a whole number')
    .min(1, 'Must book at least 1 ticket')
});

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Seat count is required',
      invalid_type_error: 'Seat count must be a whole number'
    })
    .int('Seat count must be a whole number')
    .min(1, 'Must add at least 1 seat')
});

export function parsePositiveIntParam(rawId: string, label = 'ID'): number {
  const num = Number(rawId);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`Invalid ${label}: must be a positive integer`);
  }
  return num;
}

export function normalizeEventPayload(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object') return {};
  const obj = body as Record<string, unknown>;
  return {
    ...obj,
    eventCode: obj.eventCode ?? obj.event_code,
    dateTime: obj.dateTime ?? obj.date_time,
    ticketPrice: obj.ticketPrice ?? obj.ticket_price,
    seatsAvailable: obj.seatsAvailable ?? obj.seats_available
  };
}

export function parseSchema<S extends z.ZodTypeAny>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const field = firstIssue?.path.join('.');
    const message = field ? `${field}: ${firstIssue.message}` : (firstIssue?.message ?? 'Invalid input');
    throw new ValidationError(message);
  }
  return result.data as z.output<S>;
}
