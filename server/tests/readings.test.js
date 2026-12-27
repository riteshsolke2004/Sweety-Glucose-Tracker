import crypto from 'node:crypto';
import request from 'supertest';
import app from '../src/app.js';
import { getTodayDateString, toDbDate } from '../src/utils/dateUtils.js';
import { clearRevokedTokens } from '../src/utils/tokenBlacklist.js';
import { closeDatabase, prisma, resetDatabase } from './helpers/testDb.js';
import { registerAndGetSession } from './helpers/authHelper.js';

const getOffsetDateString = (daysOffset) => {
  const today = getTodayDateString();
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + daysOffset)).toISOString().slice(0, 10);
};

describe('Blood Glucose Readings Integration Tests (/api/readings)', () => {
  let userA;
  let userB;
  const date1 = '2026-10-15';
  const date2 = '2026-10-14';

  beforeEach(async () => {
    clearRevokedTokens();
    await resetDatabase();
    userA = await registerAndGetSession(app, 'Aarav Mehta', 'aarav@example.com');
    userB = await registerAndGetSession(app, 'Diya Nair', 'diya@example.com');
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('Authentication enforcement', () => {
    it('rejects unauthenticated requests to all reading endpoints with 401', async () => {
      const id = crypto.randomUUID();
      const responses = await Promise.all([
        request(app).post('/api/readings').send({ date: date1, slot: 'AFTER_LUNCH', value: 145 }),
        request(app).get('/api/readings'),
        request(app).get(`/api/readings/${id}`),
        request(app).put(`/api/readings/${id}`).send({ date: date1, slot: 'AFTER_LUNCH', value: 145 }),
        request(app).delete(`/api/readings/${id}`),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
      }
    });
  });

  describe('Create reading & validation rules', () => {
    it('creates a valid reading tied to req.user.id and ignores client-supplied userId', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({
          userId: userB.user.id,
          date: date1,
          slot: 'AFTER_LUNCH',
          value: 145,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.reading).toMatchObject({
        date: date1,
        slot: 'AFTER_LUNCH',
        slotLabel: 'After lunch',
        value: 145,
      });

      const stored = await prisma.reading.findUnique({
        where: { id: res.body.data.reading.id },
      });
      expect(stored.userId).toBe(userA.user.id);
    });

    it('accepts boundary values 40 and 600', async () => {
      const low = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'MORNING_FASTING', value: 40 });
      const high = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_DINNER', value: 600 });

      expect(low.status).toBe(201);
      expect(high.status).toBe(201);
    });

    it('rejects missing, null, and empty glucose value', async () => {
      for (const badValue of [undefined, null, '']) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: date1, slot: 'AFTER_LUNCH', value: badValue });

        expect(res.status).toBe(400);
        expect(res.body.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              field: 'value',
              message: 'Please enter a glucose value.',
            }),
          ])
        );
      }
    });

    it('rejects values below 40, above 600, decimal values, and non-numbers', async () => {
      for (const badValue of [39, 601, 145.5, '145', true]) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: date1, slot: 'AFTER_LUNCH', value: badValue });

        expect(res.status).toBe(400);
        expect(res.body.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              field: 'value',
              message: 'Enter a whole number between 40 and 600 mg/dl.',
            }),
          ])
        );
      }
    });

    it('rejects future dates and invalid calendar dates or slots', async () => {
      const tomorrow = getOffsetDateString(1);
      const future = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: tomorrow, slot: 'MORNING_FASTING', value: 100 });

      expect(future.status).toBe(400);
      expect(future.body.errors[0].message).toBe('Date cannot be in the future.');

      for (const badDate of ['2026-02-30', '2025-02-29', '15-10-2026']) {
        const bad = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: badDate, slot: 'AFTER_LUNCH', value: 120 });
        expect(bad.status).toBe(400);
      }

      const badSlot = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'BEDTIME', value: 120 });
      expect(badSlot.status).toBe(400);
    });

    it('rejects duplicate time slot on the same date', async () => {
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 135 });

      const duplicate = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 150 });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );
    });

    it('enforces maximum of four readings per user per day', async () => {
      for (const slot of [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ]) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: date1, slot, value: 120 });
        expect(res.status).toBe(201);
      }

      const fifth = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 130 });

      expect(fifth.status).toBe(409);
      expect(fifth.body.message).toBe('You can add only 4 readings per day.');
    });

    it('handles concurrent duplicate submissions cleanly via DB unique constraint', async () => {
      const payload = { date: date1, slot: 'AFTER_LUNCH', value: 145 };

      const [res1, res2] = await Promise.all([
        request(app).post('/api/readings').set('Cookie', userA.cookie).send(payload),
        request(app).post('/api/readings').set('Cookie', userA.cookie).send(payload),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const conflict = res1.status === 409 ? res1 : res2;
      expect(conflict.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );

      const count = await prisma.reading.count({
        where: { userId: userA.user.id, date: toDbDate(date1), slot: 'AFTER_LUNCH' },
      });
      expect(count).toBe(1);
    });

    it('enforces PostgreSQL CHECK constraint for glucose values outside 40..600', async () => {
      await expect(
        prisma.$executeRaw`
          INSERT INTO "readings" ("id", "user_id", "date", "slot", "value", "updated_at")
          VALUES (${crypto.randomUUID()}::uuid, ${userA.user.id}::uuid, '2026-10-15'::date, 'AFTER_LUNCH'::"TimeSlot", 39, NOW())
        `
      ).rejects.toThrow();

      await expect(
        prisma.$executeRaw`
          INSERT INTO "readings" ("id", "user_id", "date", "slot", "value", "updated_at")
          VALUES (${crypto.randomUUID()}::uuid, ${userA.user.id}::uuid, '2026-10-15'::date, 'AFTER_LUNCH'::"TimeSlot", 601, NOW())
        `
      ).rejects.toThrow();
    });
  });

  describe('Read, sort, filter, edit, and delete', () => {
    it('sorts readings by date descending and slot order and supports ?date filter', async () => {
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date2, slot: 'AFTER_DINNER', value: 140 });
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date1, slot: 'AFTER_DINNER', value: 155 });
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date1, slot: 'MORNING_FASTING', value: 95 });
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date1, slot: 'AFTER_LUNCH', value: 145 });

      const all = await request(app).get('/api/readings').set('Cookie', userA.cookie);
      expect(all.status).toBe(200);
      expect(all.body.data.readings.map((r) => `${r.date}:${r.slot}`)).toEqual([
        `${date1}:MORNING_FASTING`,
        `${date1}:AFTER_LUNCH`,
        `${date1}:AFTER_DINNER`,
        `${date2}:AFTER_DINNER`,
      ]);

      const filtered = await request(app)
        .get(`/api/readings?date=${date1}`)
        .set('Cookie', userA.cookie);
      expect(filtered.status).toBe(200);
      expect(filtered.body.data.readings).toHaveLength(3);
      expect(filtered.body.data).toMatchObject({
        currentPage: 1,
        totalPages: 1,
        totalReadings: 3,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('supports server-side pagination with default limit 20 and stable ordering', async () => {
      // Seed 25 readings across 7 days (4 slots/day for 6 days + 1 on 7th day)
      const slots = [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ];
      const records = [];
      for (let day = 1; day <= 7; day += 1) {
        const dStr = `2026-09-${String(day).padStart(2, '0')}`;
        const slotCount = day === 7 ? 1 : 4;
        for (let s = 0; s < slotCount; s += 1) {
          records.push({
            userId: userA.user.id,
            date: toDbDate(dStr),
            slot: slots[s],
            value: 100 + day + s,
          });
        }
      }
      await prisma.reading.createMany({ data: records });

      const page1 = await request(app)
        .get('/api/readings?page=1')
        .set('Cookie', userA.cookie);
      expect(page1.status).toBe(200);
      expect(page1.body.data.readings).toHaveLength(20);
      expect(page1.body.data).toMatchObject({
        currentPage: 1,
        totalPages: 2,
        totalReadings: 25,
        hasNextPage: true,
        hasPreviousPage: false,
      });

      const page2 = await request(app)
        .get('/api/readings?page=2&limit=20')
        .set('Cookie', userA.cookie);
      expect(page2.status).toBe(200);
      expect(page2.body.data.readings).toHaveLength(5);
      expect(page2.body.data).toMatchObject({
        currentPage: 2,
        totalPages: 2,
        totalReadings: 25,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      const page1Ids = new Set(page1.body.data.readings.map((r) => r.id));
      for (const r of page2.body.data.readings) {
        expect(page1Ids.has(r.id)).toBe(false);
      }
    });

    it('returns empty pagination metadata when no readings exist', async () => {
      const res = await request(app)
        .get('/api/readings?page=1&limit=20')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({
        readings: [],
        currentPage: 1,
        totalPages: 0,
        totalReadings: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('validates pagination query params and enforces maximum limit of 100', async () => {
      for (const badQuery of [
        '?page=0',
        '?page=-1',
        '?page=1.5',
        '?page=abc',
        '?limit=0',
        '?limit=101',
        '?limit=abc',
      ]) {
        const res = await request(app)
          .get(`/api/readings${badQuery}`)
          .set('Cookie', userA.cookie);
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const maxAllowed = await request(app)
        .get('/api/readings?page=1&limit=100')
        .set('Cookie', userA.cookie);
      expect(maxAllowed.status).toBe(200);
    });

    it('updates pagination metadata after deleting the last entry on a page', async () => {
      // Seed 3 readings with limit=2 -> page 1 has 2, page 2 has 1
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date1, slot: 'MORNING_FASTING', value: 95 });
      await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date1, slot: 'AFTER_LUNCH', value: 140 });
      const last = await request(app).post('/api/readings').set('Cookie', userA.cookie).send({ date: date2, slot: 'AFTER_DINNER', value: 130 });

      const del = await request(app)
        .delete(`/api/readings/${last.body.data.reading.id}`)
        .set('Cookie', userA.cookie);
      expect(del.status).toBe(200);

      const page1After = await request(app)
        .get('/api/readings?page=1&limit=2')
        .set('Cookie', userA.cookie);
      expect(page1After.status).toBe(200);
      expect(page1After.body.data).toMatchObject({
        currentPage: 1,
        totalPages: 1,
        totalReadings: 2,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('edits a reading in place and enforces validation and slot uniqueness', async () => {
      const first = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'MORNING_FASTING', value: 95 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 145 });

      const id = first.body.data.reading.id;

      const updated = await request(app)
        .put(`/api/readings/${id}`)
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'MORNING_FASTING', value: 102 });
      expect(updated.status).toBe(200);
      expect(updated.body.data.reading.value).toBe(102);

      const conflict = await request(app)
        .put(`/api/readings/${id}`)
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 110 });
      expect(conflict.status).toBe(409);
      expect(conflict.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );
    });

    it('deletes an owned reading and returns 404 on subsequent fetch', async () => {
      const created = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'MORNING_FASTING', value: 98 });

      const id = created.body.data.reading.id;
      const del = await request(app).delete(`/api/readings/${id}`).set('Cookie', userA.cookie);
      expect(del.status).toBe(200);

      const getAfter = await request(app).get(`/api/readings/${id}`).set('Cookie', userA.cookie);
      expect(getAfter.status).toBe(404);
    });
  });

  describe('Authorization & user isolation', () => {
    it('prevents User B from viewing, updating, or deleting User A readings', async () => {
      const createdA = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 145 });
      const readingAId = createdA.body.data.reading.id;

      // User B can record the same date & slot independently
      const createdB = await request(app)
        .post('/api/readings')
        .set('Cookie', userB.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 118 });
      expect(createdB.status).toBe(201);

      const listB = await request(app).get('/api/readings').set('Cookie', userB.cookie);
      expect(listB.body.data.readings).toHaveLength(1);
      expect(listB.body.data.readings[0].id).toBe(createdB.body.data.reading.id);

      const getRes = await request(app)
        .get(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie);
      const putRes = await request(app)
        .put(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie)
        .send({ date: date1, slot: 'AFTER_LUNCH', value: 200 });
      const delRes = await request(app)
        .delete(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie);

      expect(getRes.status).toBe(404);
      expect(putRes.status).toBe(404);
      expect(delRes.status).toBe(404);
    });
  });
});
