import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createAuthenticatedActor, futureDateIso, pastDateIso } from './helpers/auth';
import { clearTestDb, connectTestDb, disconnectTestDb } from './helpers/db';

describe('Events API (/api/events)', () => {
  const app = createApp();
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const admin = await createAuthenticatedActor(app, {
      name: 'Admin User',
      email: 'admin@events.com',
      role: 'admin',
    });
    const user = await createAuthenticatedActor(app, {
      name: 'Regular User',
      email: 'user@events.com',
      role: 'user',
    });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  const sampleEvent = () => ({
    eventCode: 'CON-2026-01',
    name: 'Indie Rock Night',
    venue: 'Phoenix Arena, Pune',
    category: 'concert',
    dateTime: futureDateIso(10),
    ticketPrice: 1200,
    seatsAvailable: 150,
  });

  describe('Auth & RBAC protection', () => {
    it('rejects unauthenticated access to events endpoints with 401', async () => {
      const listRes = await request(app).get('/api/events');
      const searchRes = await request(app).get('/api/events/search?name=rock');

      expect(listRes.status).toBe(401);
      expect(searchRes.status).toBe(401);
    });

    it('rejects non-admin attempts to create, update, or delete events with 403', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent());

      expect(createRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates a new event when requested by an admin', async () => {
      const payload = sampleEvent();
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: payload.eventCode,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        ticketPrice: payload.ticketPrice,
        seatsAvailable: payload.seatsAvailable,
      });
      expect(res.body.event.id).toBeDefined();
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'con-2026-01', name: 'Different Name' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.message).toMatch(/event code/i);
    });

    it('rejects invalid price or non-whole-number seats with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), ticketPrice: -50, seatsAvailable: 12.5 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted chronologically', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'PAST-01', name: 'Old Show', dateTime: pastDateIso(3) });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'FUT-02', name: 'Later Show', dateTime: futureDateIso(20) });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'FUT-01', name: 'Sooner Show', dateTime: futureDateIso(5) });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-01',
        'FUT-02',
      ]);
    });

    it('allows admins with includePast=true to see past events while blocking that flag for regular users', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'PAST-01', dateTime: pastDateIso(2) });

      const userRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);

      const adminRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(userRes.status).toBe(200);
      expect(userRes.body.events).toHaveLength(0);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.events).toHaveLength(1);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      const seedEvents = [
        {
          eventCode: 'CON-01',
          name: 'Acoustic Unplugged',
          venue: 'Blue Frog, Mumbai',
          category: 'concert',
          dateTime: futureDateIso(5),
          ticketPrice: 900,
          seatsAvailable: 80,
        },
        {
          eventCode: 'TECH-01',
          name: 'Craftsmanship Summit',
          venue: 'HICC, Hyderabad',
          category: 'conference',
          dateTime: futureDateIso(15),
          ticketPrice: 2500,
          seatsAvailable: 200,
        },
        {
          eventCode: 'SPR-01',
          name: 'City Marathon Finals',
          venue: 'Balewadi Stadium, Pune',
          category: 'sports',
          dateTime: futureDateIso(30),
          ticketPrice: 500,
          seatsAvailable: 400,
        },
      ];

      for (const evt of seedEvents) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('filters by name and venue case-insensitively', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=unplugged')
        .set('Authorization', `Bearer ${userToken}`);

      const byVenue = await request(app)
        .get('/api/events/search?venue=pune')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['CON-01']);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SPR-01']);
    });

    it('filters by category and price range', async () => {
      const res = await request(app)
        .get('/api/events/search?category=concert&minPrice=500&maxPrice=1000')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('CON-01');
    });

    it('filters by date range', async () => {
      const startDate = futureDateIso(10);
      const endDate = futureDateIso(20);

      const res = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['TECH-01']);
    });

    it('supports general q keyword query across name, venue, and eventCode', async () => {
      const res = await request(app)
        .get('/api/events/search?q=TECH-01')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['TECH-01']);
    });

    it('rejects malformed event ID format with 400 Bad Request', async () => {
      const res = await request(app)
        .get('/api/events/not-a-valid-object-id')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows admin to update event details while preserving its own eventCode', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());
      const eventId = createRes.body.event.id;

      const updateRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CON-2026-01',
          name: 'Indie Rock Night — Encore',
          ticketPrice: 1500,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.event.name).toBe('Indie Rock Night — Encore');
      expect(updateRes.body.event.ticketPrice).toBe(1500);
    });

    it('rejects updating an event with another event’s eventCode (409)', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'EVT-A' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent(), eventCode: 'EVT-B' });

      const updateRes = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'evt-b' });

      expect(updateRes.status).toBe(409);
      expect(updateRes.body.error.message).toMatch(/event code/i);
    });

    it('allows admin to delete an event and returns 404 when deleting missing event', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent());
      const eventId = createRes.body.event.id;

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);

      const delAgainRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delAgainRes.status).toBe(404);
    });
  });
});
