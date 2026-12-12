import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import type {
  CreateEventInput,
  EventRecord,
  EventRepository,
  UpdateEventInput
} from '../repositories/eventRepository.js';

export interface SearchEventParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export class EventService {
  constructor(private readonly events: EventRepository) {}

  listUpcoming(includePast = false): EventRecord[] {
    return this.events.listUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(params: SearchEventParams): EventRecord[] {
    const rawFrom = params.dateFrom ?? params.startDate;
    const rawTo = params.dateTo ?? params.endDate;

    const dateFrom = rawFrom ? this.normalizeBoundaryDate(rawFrom, 'start') : undefined;
    const dateTo = rawTo ? this.normalizeBoundaryDate(rawTo, 'end') : undefined;

    if (
      params.minPrice !== undefined &&
      params.maxPrice !== undefined &&
      params.minPrice > params.maxPrice
    ) {
      throw new ValidationError('minPrice cannot be greater than maxPrice');
    }

    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ValidationError('dateFrom cannot be after dateTo');
    }

    return this.events.search({
      q: params.q,
      name: params.name,
      venue: params.venue,
      category: params.category,
      dateFrom,
      dateTo,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      includePast: params.includePast,
      nowIso: new Date().toISOString()
    });
  }

  getById(id: number): EventRecord {
    const event = this.events.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return event;
  }

  createEvent(input: CreateEventInput): EventRecord {
    const existing = this.events.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        `An event with event code "${input.eventCode}" already exists`,
        'DUPLICATE_EVENT_CODE'
      );
    }

    return this.events.create(input);
  }

  updateEvent(id: number, input: UpdateEventInput): EventRecord {
    const existing = this.events.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    if (input.eventCode !== undefined) {
      const codeOwner = this.events.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          `Another event already uses event code "${input.eventCode}"`,
          'DUPLICATE_EVENT_CODE'
        );
      }
    }

    const updated = this.events.update(id, input);
    if (!updated) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.events.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }
  }

  private normalizeBoundaryDate(raw: string, boundary: 'start' | 'end'): string {
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
    const parsed = isDateOnly
      ? new Date(`${raw}T${boundary === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`)
      : new Date(raw);

    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`Invalid date filter: "${raw}"`);
    }
    return parsed.toISOString();
  }
}
