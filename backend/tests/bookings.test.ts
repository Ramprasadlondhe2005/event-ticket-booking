import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { EventModel } from '../src/modules/events/event.model';
import { createAuthenticatedActor, futureDateIso, pastDateIso } from './helpers/auth';
import { clearTestDb, connectTestDb, disconnectTestDb } from './helpers/db';

describe('Bookings & Seats API (/api/events/:id/book, /add-seats, /api/bookings/*)', () => {
  const app = createApp();
  let adminToken: string;
  let aliceToken: string;
  let aliceId: string;
  let bobToken: string;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    const admin = await createAuthenticatedActor(app, {
      name: 'Admin Organizer',
      email: 'admin@bookings.com',
      role: 'admin',
    });
    const alice = await createAuthenticatedActor(app, {
      name: 'Alice',
      email: 'alice@bookings.com',
      role: 'user',
    });
    const bob = await createAuthenticatedActor(app, {
      name: 'Bob',
      email: 'bob@bookings.com',
      role: 'user',
    });
    adminToken = admin.token;
    aliceToken = alice.token;
    aliceId = alice.user.id;
    bobToken = bob.token;
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  async function createUpcomingEvent(overrides: Record<string, unknown> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-01',
        name: 'Jazz Evening',
        venue: 'NCPA, Mumbai',
        category: 'concert',
        dateTime: futureDateIso(7),
        ticketPrice: 750,
        seatsAvailable: 10,
        ...overrides,
      });
    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seatsAvailable, and snapshots totalPrice', async () => {
      const event = await createUpcomingEvent({ ticketPrice: 800, seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        userId: aliceId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 2400,
        status: 'confirmed',
      });
      expect(bookRes.body.booking.bookedAt).toBeDefined();
      expect(bookRes.body.event.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT alter existing booking totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1200 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.bookings).toHaveLength(1);
      expect(myBookingsRes.body.bookings[0].totalPrice).toBe(2400);
    });

    it('rejects non-whole, zero, and negative ticket counts without changing seats', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, '2']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const checkEvent = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(checkEvent.body.event.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than available seats without changing seats', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/seat/i);

      const checkEvent = await request(app)
        .get(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(checkEvent.body.event.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event', async () => {
      const pastEvent = await createUpcomingEvent({
        eventCode: 'PAST-BOOK-01',
        dateTime: pastDateIso(1),
        seatsAvailable: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/past|started/i);
    });

    it('prevents overbooking when two users race for the remaining seats', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 4 });

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${bobToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [resA.status, resB.status].sort();
      expect(statuses).toEqual([201, 409]);

      const updatedEvent = await EventModel.findById(event.id);
      expect(updatedEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add whole-number seats and rejects non-admin or invalid seat counts', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 5 });

      const userAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 20 });
      expect(userAttempt.status).toBe(403);

      const badCount = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badCount.status).toBe(400);

      const adminAdd = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(adminAdd.status).toBe(200);
      expect(adminAdd.body.event.seatsAvailable).toBe(55);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user’s bookings with event metadata', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(1);
      expect(aliceBookings.body.bookings[0].tickets).toBe(2);
      expect(aliceBookings.body.bookings[0].event).toMatchObject({
        id: event.id,
        eventCode: 'BOOK-01',
        name: 'Jazz Evening',
      });
    });

    it('blocks other users (including admin) from cancelling someone else’s booking', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.booking.id;

      const bobCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobCancel.status).toBe(403);

      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('cancels confirmed booking, returns seats, and rejects double-cancellation', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventAfterCancel = await EventModel.findById(event.id);
      expect(eventAfterCancel?.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(secondCancel.status).toBe(409);

      const eventAfterSecond = await EventModel.findById(event.id);
      expect(eventAfterSecond?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation once the event has already started', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      // Simulate time passing so the event is now in the past
      await EventModel.findByIdAndUpdate(event.id, { dateTime: new Date(pastDateIso(1)) });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error.message).toMatch(/started|past/i);

      const eventCheck = await EventModel.findById(event.id);
      expect(eventCheck?.seatsAvailable).toBe(8);
    });

    it('prevents double seat restoration under concurrent cancel requests', async () => {
      const event = await createUpcomingEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      const bookingId = bookRes.body.booking.id;

      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${aliceToken}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${aliceToken}`),
      ]);

      expect([c1.status, c2.status].sort()).toEqual([200, 409]);

      const eventAfter = await EventModel.findById(event.id);
      expect(eventAfter?.seatsAvailable).toBe(10);
    });
  });
});
