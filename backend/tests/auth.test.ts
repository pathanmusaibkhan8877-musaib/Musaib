import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createTestDb, type TestDbContext } from './helpers/testDb.js';

describe('Authentication API', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without passwordHash', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alex Rivera',
          email: 'alex@example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: expect.any(Number),
        name: 'Alex Rivera',
        email: 'alex@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password_hash).toBeUndefined();
    });

    it('rejects duplicate email registration case-insensitively with 409', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      await request(app).post('/api/auth/register').send({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'Password123!'
      });

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Alex Two',
        email: 'ALEX@example.com',
        password: 'Password123!'
      });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/already/i);
    });

    it('ignores attempts to self-assign admin role during public registration', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects invalid input fields with 400', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123'
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user with valid credentials', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      await request(app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@example.com',
        password: 'SecretPass99!'
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'MAYA@example.com',
        password: 'SecretPass99!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Maya Lin',
        email: 'maya@example.com',
        role: 'user'
      });
    });

    it('rejects wrong password or non-existent user with 401', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      await request(app).post('/api/auth/register').send({
        name: 'Maya Lin',
        email: 'maya@example.com',
        password: 'SecretPass99!'
      });

      const badPass = await request(app).post('/api/auth/login').send({
        email: 'maya@example.com',
        password: 'WrongPassword'
      });
      expect(badPass.status).toBe(401);

      const unknown = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPass99!'
      });
      expect(unknown.status).toBe(401);
    });
  });

  describe('Protected auth check (GET /api/auth/me)', () => {
    it('rejects requests without a valid Bearer token with 401', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      const noHeader = await request(app).get('/api/auth/me');
      expect(noHeader.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);
    });

    it('returns the current user profile when authenticated', async () => {
      const app = createApp(ctx.db, { jwtSecret: 'test-secret' });

      const reg = await request(app).post('/api/auth/register').send({
        name: 'Samira Patel',
        email: 'samira@example.com',
        password: 'Password123!'
      });

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(me.status).toBe(200);
      expect(me.body.user).toMatchObject({
        name: 'Samira Patel',
        email: 'samira@example.com',
        role: 'user'
      });
    });
  });
});
