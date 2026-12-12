import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { EventRepository } from '../src/repositories/eventRepository.js';
import {
  createTestUserWithToken,
  futureIsoDate,
  pastIsoDate,
  TEST_JWT_SECRET
} from './helpers/authHelper.js';
import { createTestDb, type TestDbContext } from './helpers/testDb.js';

describe('Bookings & Seat Management API', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, calculates totalPrice at booking time, and decrements seatsAvailable', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { user, token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BK-001',
          name: 'Symphony Gala',
          venue: 'Grand Opera House',
          category: 'concert',
          dateTime: futureIsoDate(10),
          ticketPrice: 49.99,
          seatsAvailable: 10
        });

      const eventId = evtRes.body.event.id;

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        id: expect.any(Number),
        bookingCode: expect.any(String),
        userId: user.id,
        eventId,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
        bookedAt: expect.any(String)
      });
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Even if admin updates price later, existing booking keeps totalPrice at time of booking
      await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.99 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects invalid ticket counts (0, negative, decimal, non-number) without changing seats', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BK-VAL',
          name: 'Validation Show',
          venue: 'Club Alpha',
          category: 'concert',
          dateTime: futureIsoDate(7),
          ticketPrice: 25,
          seatsAvailable: 15
        });

      const eventId = evtRes.body.event.id;

      for (const badTickets of [0, -2, 1.5, 'two', null]) {
        const res = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.error).toBeDefined();
      }

      const checkEvt = await request(app)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(checkEvt.body.event.seatsAvailable).toBe(15);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without changing seats', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BK-CAP',
          name: 'Intimate Acoustic',
          venue: 'Tiny Room',
          category: 'concert',
          dateTime: futureIsoDate(5),
          ticketPrice: 60,
          seatsAvailable: 4
        });

      const eventId = evtRes.body.event.id;

      const res = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seat/i);

      const checkEvt = await request(app)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(checkEvt.body.event.seatsAvailable).toBe(4);
    });

    it('rejects booking for past events', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BK-PAST',
          name: 'Yesterday Show',
          venue: 'Old Stage',
          category: 'theatre',
          dateTime: pastIsoDate(1),
          ticketPrice: 35,
          seatsAvailable: 20
        });

      const res = await request(app)
        .post(`/api/events/${evtRes.body.event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin only)', () => {
    it('allows admin to add seats and rejects non-admin or invalid seat counts', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SEAT-1',
          name: 'Tech Conference',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureIsoDate(15),
          ticketPrice: 120,
          seatsAvailable: 100
        });

      const eventId = evtRes.body.event.id;

      const forbidden = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const ok = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(ok.status).toBe(200);
      expect(ok.body.event.seatsAvailable).toBe(150);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userAToken } = await createTestUserWithToken(ctx.db, { role: 'user' });
      const { token: userBToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ME-1',
          name: 'Derby Match',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIsoDate(12),
          ticketPrice: 80,
          seatsAvailable: 50
        });
      const eventId = evtRes.body.event.id;

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 1 });

      const resA = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAToken}`);
      expect(resA.status).toBe(200);
      expect(resA.body.bookings).toHaveLength(1);
      expect(resA.body.bookings[0].tickets).toBe(2);
    });

    it('cancels a booking, restores seats, prevents double-cancel, and blocks other users', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: ownerToken } = await createTestUserWithToken(ctx.db, { role: 'user' });
      const { token: otherToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAN-1',
          name: 'Theatre Premiere',
          venue: 'Royal Playhouse',
          category: 'theatre',
          dateTime: futureIsoDate(8),
          ticketPrice: 70,
          seatsAvailable: 20
        });
      const eventId = evtRes.body.event.id;

      const bookingRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 4 });
      const bookingId = bookingRes.body.booking.id;

      // Another user (even admin) cannot cancel someone else's booking
      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(otherCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');
      expect(cancelRes.body.event.seatsAvailable).toBe(20);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(secondCancel.status).toBe(409);

      const checkEvt = await request(app)
        .get(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(checkEvt.body.event.seatsAvailable).toBe(20);
    });

    it('prevents cancelling a booking after the event has already started', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const evtRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CAN-STARTED',
          name: 'Soon Starting Show',
          venue: 'Arena X',
          category: 'concert',
          dateTime: futureIsoDate(2),
          ticketPrice: 50,
          seatsAvailable: 10
        });
      const eventId = evtRes.body.event.id;

      const bookingRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Simulate time passing so the event is now in the past
      const eventRepo = new EventRepository(ctx.db);
      eventRepo.update(eventId, { dateTime: pastIsoDate(1) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
