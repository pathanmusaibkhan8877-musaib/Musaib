import type { DatabaseSync } from 'node:sqlite';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: number;
  bookingCode: string;
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
}

export interface BookingWithEvent extends BookingRecord {
  event: {
    id: number;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
  };
}

interface RawBookingRow {
  id: number;
  booking_code: string;
  user_id: number;
  event_id: number;
  tickets: number;
  unit_price: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

interface RawBookingWithEventRow extends RawBookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, booking_code, user_id, event_id, tickets, unit_price,
                total_price, booked_at, status, cancelled_at
         FROM bookings WHERE id = ?`
      )
      .get(id) as RawBookingRow | undefined;

    return row ? this.mapRow(row) : null;
  }

  findByUserId(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.id, b.booking_code, b.user_id, b.event_id, b.tickets, b.unit_price,
                b.total_price, b.booked_at, b.status, b.cancelled_at,
                e.event_code, e.name AS event_name, e.venue AS event_venue,
                e.category AS event_category, e.date_time AS event_date_time,
                e.ticket_price AS event_ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC, b.id DESC`
      )
      .all(userId) as unknown as RawBookingWithEventRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: row.event_ticket_price
      }
    }));
  }

  create(input: {
    bookingCode: string;
    userId: number;
    eventId: number;
    tickets: number;
    unitPrice: number;
    totalPrice: number;
    bookedAt: string;
  }): BookingRecord {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (
          booking_code, user_id, event_id, tickets, unit_price, total_price, booked_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')`
      )
      .run(
        input.bookingCode,
        input.userId,
        input.eventId,
        input.tickets,
        input.unitPrice,
        input.totalPrice,
        input.bookedAt
      );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  markCancelled(id: number, cancelledAt: string): BookingRecord | null {
    const result = this.db
      .prepare(
        `UPDATE bookings
         SET status = 'cancelled', cancelled_at = ?
         WHERE id = ? AND status = 'confirmed'`
      )
      .run(cancelledAt, id);

    if (Number(result.changes) === 0) return null;
    return this.findById(id);
  }

  private mapRow(row: RawBookingRow): BookingRecord {
    return {
      id: row.id,
      bookingCode: row.booking_code,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      unitPrice: row.unit_price,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
      cancelledAt: row.cancelled_at
    };
  }
}
