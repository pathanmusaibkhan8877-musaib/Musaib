import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

export interface EventRecord {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description?: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

interface RawEventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, description, date_time,
                ticket_price, seats_available, created_at, updated_at
         FROM events WHERE id = ?`
      )
      .get(id) as RawEventRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, description, date_time,
                ticket_price, seats_available, created_at, updated_at
         FROM events WHERE event_code = ? COLLATE NOCASE`
      )
      .get(eventCode.trim()) as RawEventRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  listUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const sql = includePast
      ? `SELECT id, event_code, name, venue, category, description, date_time,
                ticket_price, seats_available, created_at, updated_at
         FROM events ORDER BY date_time ASC`
      : `SELECT id, event_code, name, venue, category, description, date_time,
                ticket_price, seats_available, created_at, updated_at
         FROM events WHERE date_time > ? ORDER BY date_time ASC`;

    const rows = (
      includePast ? this.db.prepare(sql).all() : this.db.prepare(sql).all(nowIso)
    ) as unknown as RawEventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const clauses: string[] = [];
    const params: SQLInputValue[] = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.q) {
      clauses.push('(LOWER(name) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(event_code) LIKE ?)');
      const term = `%${filters.q.toLowerCase()}%`;
      params.push(term, term, term);
    }

    if (filters.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }

    if (filters.category && filters.category !== 'all') {
      clauses.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }

    if (filters.dateFrom) {
      clauses.push('date_time >= ?');
      params.push(filters.dateFrom);
    }

    if (filters.dateTo) {
      clauses.push('date_time <= ?');
      params.push(filters.dateTo);
    }

    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(
        `SELECT id, event_code, name, venue, category, description, date_time,
                ticket_price, seats_available, created_at, updated_at
         FROM events ${whereClause}
         ORDER BY date_time ASC`
      )
      .all(...params) as unknown as RawEventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  create(input: CreateEventInput): EventRecord {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `INSERT INTO events (
          event_code, name, venue, category, description,
          date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.eventCode.trim(),
        input.name.trim(),
        input.venue.trim(),
        input.category.trim().toLowerCase(),
        (input.description ?? '').trim(),
        input.dateTime,
        Number(input.ticketPrice.toFixed(2)),
        input.seatsAvailable,
        now,
        now
      );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, input: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, description = ?,
             date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        input.eventCode !== undefined ? input.eventCode.trim() : existing.eventCode,
        input.name !== undefined ? input.name.trim() : existing.name,
        input.venue !== undefined ? input.venue.trim() : existing.venue,
        input.category !== undefined ? input.category.trim().toLowerCase() : existing.category,
        input.description !== undefined ? input.description.trim() : existing.description,
        input.dateTime !== undefined ? input.dateTime : existing.dateTime,
        input.ticketPrice !== undefined
          ? Number(input.ticketPrice.toFixed(2))
          : existing.ticketPrice,
        input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable,
        now,
        id
      );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ? AND (seats_available + ?) >= 0`
      )
      .run(delta, now, id, delta);

    if (Number(result.changes) === 0) return null;
    return this.findById(id);
  }

  private mapRow(row: RawEventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      description: row.description,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}
