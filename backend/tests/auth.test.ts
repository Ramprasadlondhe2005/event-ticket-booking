import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { clearTestDb, connectTestDb, disconnectTestDb } from './helpers/db';

describe('Auth API (/api/auth)', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'Aarav@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'user',
      });
      expect(res.body.user.id).toBeDefined();
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects duplicate email registration regardless of casing', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav',
        email: 'aarav@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another User',
        email: 'AARAV@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already exists|registered/i);
    });

    it('rejects invalid input such as malformed email or short password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('ignores arbitrary role escalation and defaults role to user', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('allows admin registration when valid adminInviteCode is supplied', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Event Organizer',
        email: 'admin@example.com',
        password: 'Password123!',
        adminInviteCode: env.adminInviteCode,
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('admin');
    });

    it('rejects invalid adminInviteCode with 403 Forbidden', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Fake Admin',
        email: 'fakeadmin@example.com',
        password: 'Password123!',
        adminInviteCode: 'wrong-code',
      });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Priya Nair',
        email: 'priya@example.com',
        password: 'Password123!',
      });
    });

    it('logs in with valid credentials and returns JWT token and user profile', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'PRIYA@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Priya Nair',
        email: 'priya@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects incorrect password with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toMatch(/invalid/i);
    });

    it('rejects non-existent email with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('Protected Auth Middleware (GET /api/auth/me)', () => {
    it('rejects missing bearer token with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects tampered bearer token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('returns authenticated user profile for valid token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Rohan Mehta',
        email: 'rohan@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Rohan Mehta',
        email: 'rohan@example.com',
        role: 'user',
      });
    });
  });
});
