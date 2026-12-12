import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import {
  createTestUserWithToken,
  futureIsoDate,
  pastIsoDate,
  TEST_JWT_SECRET
} from './helpers/authHelper.js';
import { createTestDb, type TestDbContext } from './helpers/testDb.js';

describe('Events API', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects unauthenticated access to GET /api/events with 401', async () => {
    const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  describe('POST /api/events (Admin only)', () => {
    it('rejects non-admin users with 403', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'CON-101',
          name: 'Synthwave Night',
          venue: 'Echo Arena',
          category: 'concert',
          dateTime: futureIsoDate(10),
          ticketPrice: 75,
          seatsAvailable: 120
        });

      expect(res.status).toBe(403);
    });

    it('creates a new event when requested by an admin', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token } = await createTestUserWithToken(ctx.db, { role: 'admin' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'TypeScript Summit',
          venue: 'Moscone West',
          category: 'conference',
          description: 'Annual conference on typed systems.',
          dateTime: futureIsoDate(14),
          ticketPrice: 199.5,
          seatsAvailable: 250
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        id: expect.any(Number),
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Moscone West',
        category: 'conference',
        ticketPrice: 199.5,
        seatsAvailable: 250
      });
    });

    it('rejects duplicate event codes case-insensitively with 409', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token } = await createTestUserWithToken(ctx.db, { role: 'admin' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'EVT-UNIQUE-1',
          name: 'First Event',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: futureIsoDate(5),
          ticketPrice: 50,
          seatsAvailable: 100
        });

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'evt-unique-1',
          name: 'Second Event',
          venue: 'Other Hall',
          category: 'theatre',
          dateTime: futureIsoDate(6),
          ticketPrice: 60,
          seatsAvailable: 80
        });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events ordered by dateTime ascending', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-001',
          name: 'Past Gala',
          venue: 'Old Theatre',
          category: 'theatre',
          dateTime: pastIsoDate(3),
          ticketPrice: 40,
          seatsAvailable: 50
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UP-LATER',
          name: 'Later Concert',
          venue: 'Stadium B',
          category: 'concert',
          dateTime: futureIsoDate(20),
          ticketPrice: 90,
          seatsAvailable: 300
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UP-SOON',
          name: 'Sooner Match',
          venue: 'Arena A',
          category: 'sports',
          dateTime: futureIsoDate(4),
          ticketPrice: 45,
          seatsAvailable: 150
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'UP-SOON',
        'UP-LATER'
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters upcoming events by name, venue, category, date range, and price range', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const events = [
        {
          eventCode: 'S-1',
          name: 'Midnight Jazz Live',
          venue: 'Blue Note Club',
          category: 'concert',
          dateTime: futureIsoDate(5),
          ticketPrice: 55,
          seatsAvailable: 80
        },
        {
          eventCode: 'S-2',
          name: 'AI Builders Conf',
          venue: 'Tech Hub Convention',
          category: 'conference',
          dateTime: futureIsoDate(15),
          ticketPrice: 250,
          seatsAvailable: 400
        },
        {
          eventCode: 'S-3',
          name: 'Championship Finals',
          venue: 'Metro Stadium',
          category: 'sports',
          dateTime: futureIsoDate(25),
          ticketPrice: 120,
          seatsAvailable: 1000
        }
      ];

      for (const evt of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('S-1');

      const byVenueAndCategory = await request(app)
        .get('/api/events/search?venue=convention&category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndCategory.body.events).toHaveLength(1);
      expect(byVenueAndCategory.body.events[0].eventCode).toBe('S-2');

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.body.events).toHaveLength(1);
      expect(byPriceRange.body.events[0].eventCode).toBe('S-3');

      const byDateRange = await request(app)
        .get(
          `/api/events/search?dateFrom=${encodeURIComponent(futureIsoDate(10))}&dateTo=${encodeURIComponent(futureIsoDate(20))}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('S-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id (Admin only)', () => {
    it('updates an event and rejects duplicate event codes on update', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });
      const { token: userToken } = await createTestUserWithToken(ctx.db, { role: 'user' });

      const e1 = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'theatre',
          dateTime: futureIsoDate(8),
          ticketPrice: 40,
          seatsAvailable: 60
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-2',
          name: 'Other Event',
          venue: 'Venue 2',
          category: 'theatre',
          dateTime: futureIsoDate(9),
          ticketPrice: 50,
          seatsAvailable: 60
        });

      const forbidden = await request(app)
        .put(`/api/events/${e1.body.event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked Name' });
      expect(forbidden.status).toBe(403);

      const conflict = await request(app)
        .put(`/api/events/${e1.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-2' });
      expect(conflict.status).toBe(409);

      const updated = await request(app)
        .put(`/api/events/${e1.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-1',
          name: 'Updated Drama Night',
          ticketPrice: 55
        });
      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe('Updated Drama Night');
      expect(updated.body.event.ticketPrice).toBe(55);
    });

    it('deletes an event as admin and returns 404 for unknown event', async () => {
      const app = createApp(ctx.db, { jwtSecret: TEST_JWT_SECRET });
      const { token: adminToken } = await createTestUserWithToken(ctx.db, { role: 'admin' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Temporary Show',
          venue: 'Pop-up Stage',
          category: 'concert',
          dateTime: futureIsoDate(12),
          ticketPrice: 30,
          seatsAvailable: 50
        });

      const del = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(del.status).toBe(200);

      const delAgain = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delAgain.status).toBe(404);
    });
  });
});
