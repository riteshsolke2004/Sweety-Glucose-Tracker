import crypto from 'node:crypto';
import { jest } from '@jest/globals';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-for-sweety-readings-suite-123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_COOKIE_NAME = 'sweety_token';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_TIMEZONE = 'Asia/Kolkata';

const usersById = new Map();
const usersByEmail = new Map();
const readingsById = new Map();
let nextReadingWriteError = null;

const applySelect = (record, select) => {
  if (!select) {
    return { ...record };
  }
  const selected = {};
  for (const [key, include] of Object.entries(select)) {
    if (include) {
      selected[key] = record[key];
    }
  }
  return selected;
};

const dateKey = (d) =>
  d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10);

const matchesReadingWhere = (record, where = {}) => {
  if (where.id) {
    if (typeof where.id === 'string' && record.id !== where.id) {
      return false;
    }
    if (typeof where.id === 'object' && where.id.not && record.id === where.id.not) {
      return false;
    }
  }
  if (where.userId && record.userId !== where.userId) {
    return false;
  }
  if (where.date && dateKey(record.date) !== dateKey(where.date)) {
    return false;
  }
  if (where.slot && record.slot !== where.slot) {
    return false;
  }
  return true;
};

const readingDelegate = {
  count: jest.fn(async ({ where }) => {
    let total = 0;
    for (const r of readingsById.values()) {
      if (matchesReadingWhere(r, where)) {
        total += 1;
      }
    }
    return total;
  }),
  findFirst: jest.fn(async ({ where, select }) => {
    for (const r of readingsById.values()) {
      if (matchesReadingWhere(r, where)) {
        return applySelect(r, select);
      }
    }
    return null;
  }),
  findMany: jest.fn(async ({ where, select }) => {
    const matched = [];
    for (const r of readingsById.values()) {
      if (matchesReadingWhere(r, where)) {
        matched.push(r);
      }
    }
    matched.sort((a, b) => {
      const dateCmp = dateKey(b.date).localeCompare(dateKey(a.date));
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return a.createdAt - b.createdAt;
    });
    return matched.map((r) => applySelect(r, select));
  }),
  create: jest.fn(async ({ data, select }) => {
    if (nextReadingWriteError) {
      const err = nextReadingWriteError;
      nextReadingWriteError = null;
      throw err;
    }

    for (const r of readingsById.values()) {
      if (
        r.userId === data.userId &&
        dateKey(r.date) === dateKey(data.date) &&
        r.slot === data.slot
      ) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
    }

    const now = new Date();
    const record = {
      id: crypto.randomUUID(),
      userId: data.userId,
      date: data.date,
      slot: data.slot,
      value: data.value,
      createdAt: now,
      updatedAt: now,
    };
    readingsById.set(record.id, record);
    return applySelect(record, select);
  }),
  update: jest.fn(async ({ where, data, select }) => {
    if (nextReadingWriteError) {
      const err = nextReadingWriteError;
      nextReadingWriteError = null;
      throw err;
    }

    const record = readingsById.get(where.id);
    if (!record) {
      const err = new Error('Record not found');
      err.code = 'P2025';
      throw err;
    }

    const nextDate = data.date ?? record.date;
    const nextSlot = data.slot ?? record.slot;

    for (const r of readingsById.values()) {
      if (
        r.id !== record.id &&
        r.userId === record.userId &&
        dateKey(r.date) === dateKey(nextDate) &&
        r.slot === nextSlot
      ) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
    }

    record.date = nextDate;
    record.slot = nextSlot;
    record.value = data.value ?? record.value;
    record.updatedAt = new Date();
    return applySelect(record, select);
  }),
  deleteMany: jest.fn(async ({ where }) => {
    let count = 0;
    for (const [id, r] of readingsById.entries()) {
      if (matchesReadingWhere(r, where)) {
        readingsById.delete(id);
        count += 1;
      }
    }
    return { count };
  }),
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where, select }) => {
      const user = where.id
        ? usersById.get(where.id)
        : where.email
          ? usersByEmail.get(where.email)
          : null;
      return user ? applySelect(user, select) : null;
    }),
    create: jest.fn(async ({ data, select }) => {
      const now = new Date();
      const record = {
        id: crypto.randomUUID(),
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        createdAt: now,
        updatedAt: now,
      };
      usersById.set(record.id, record);
      usersByEmail.set(record.email, record);
      return applySelect(record, select);
    }),
  },
  reading: readingDelegate,
  $transaction: jest.fn(async (callback) => callback({ reading: readingDelegate })),
  $connect: jest.fn(async () => {}),
  $disconnect: jest.fn(async () => {}),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({
  default: mockPrisma,
  connectDatabase: mockPrisma.$connect,
  disconnectDatabase: mockPrisma.$disconnect,
}));

const { default: app } = await import('../src/app.js');
const { getTodayDateString } = await import('../src/utils/dateUtils.js');

const extractCookiePair = (setCookieHeader) => {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const authCookie = cookies.find((c) => c.startsWith('sweety_token='));
  return authCookie ? authCookie.split(';')[0] : '';
};

const registerAndGetSession = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'StrongPassword123!',
  });
  return {
    user: res.body.data.user,
    cookie: extractCookiePair(res.headers['set-cookie']),
  };
};

const getOffsetDateString = (daysOffset) => {
  const today = getTodayDateString();
  const [y, m, d] = today.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysOffset));
  return dt.toISOString().slice(0, 10);
};

describe('Blood Glucose Readings API (/api/readings)', () => {
  let userA;
  let userB;
  const pastDate1 = '2026-10-15';
  const pastDate2 = '2026-10-14';

  beforeEach(async () => {
    usersById.clear();
    usersByEmail.clear();
    readingsById.clear();
    nextReadingWriteError = null;
    jest.clearAllMocks();

    userA = await registerAndGetSession('Aarav Mehta', 'aarav@example.com');
    userB = await registerAndGetSession('Diya Nair', 'diya@example.com');
  });

  describe('Authentication requirement', () => {
    it('rejects unauthenticated requests to all reading endpoints with 401', async () => {
      const dummyId = crypto.randomUUID();
      const responses = await Promise.all([
        request(app).post('/api/readings').send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 140 }),
        request(app).get('/api/readings'),
        request(app).get(`/api/readings/${dummyId}`),
        request(app).put(`/api/readings/${dummyId}`).send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 140 }),
        request(app).delete(`/api/readings/${dummyId}`),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('POST /api/readings', () => {
    it('creates a reading bound to the authenticated user and ignores client-supplied userId', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({
          userId: userB.user.id,
          date: pastDate1,
          slot: 'AFTER_LUNCH',
          value: 145,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reading).toMatchObject({
        date: pastDate1,
        slot: 'AFTER_LUNCH',
        slotLabel: 'After lunch',
        value: 145,
      });

      const stored = readingsById.get(res.body.data.reading.id);
      expect(stored.userId).toBe(userA.user.id);
    });

    it('accepts boundary glucose values 40 and 600', async () => {
      const low = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 40 });
      const high = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_DINNER', value: 600 });

      expect(low.status).toBe(201);
      expect(high.status).toBe(201);
    });

    it('rejects missing, null, or empty glucose value with required message', async () => {
      for (const badValue of [undefined, null, '']) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: badValue });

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

    it('rejects out-of-range, decimal, and non-numeric glucose values', async () => {
      for (const badValue of [39, 601, 145.5, '145', true]) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: badValue });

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

    it('rejects future dates with exact message', async () => {
      const tomorrow = getOffsetDateString(1);
      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: tomorrow, slot: 'MORNING_FASTING', value: 100 });

      expect(res.status).toBe(400);
      expect(res.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'date',
            message: 'Date cannot be in the future.',
          }),
        ])
      );
    });

    it('rejects invalid calendar dates and invalid time slots', async () => {
      for (const badDate of ['2026-02-30', '2025-02-29', '15-10-2026', '2026-13-01']) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: badDate, slot: 'AFTER_LUNCH', value: 120 });

        expect(res.status).toBe(400);
        expect(res.body.errors[0].field).toBe('date');
      }

      const badSlot = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MIDNIGHT_SNACK', value: 120 });

      expect(badSlot.status).toBe(400);
      expect(badSlot.body.errors[0].field).toBe('slot');
    });

    it('rejects duplicate slot on the same date for the same user', async () => {
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 135 });

      const duplicate = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 150 });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );
    });

    it('enforces maximum of 4 readings per user per day', async () => {
      const slots = [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ];
      for (const slot of slots) {
        const res = await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: pastDate1, slot, value: 120 });
        expect(res.status).toBe(201);
      }

      const fifth = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 130 });

      expect(fifth.status).toBe(409);
      expect(fifth.body.message).toBe('You can add only 4 readings per day.');
    });

    it('translates concurrent database P2002 error into friendly duplicate slot message', async () => {
      const raceErr = new Error('Unique constraint failed');
      raceErr.code = 'P2002';
      nextReadingWriteError = raceErr;

      const res = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 145 });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );
    });
  });

  describe('GET /api/readings and GET /api/readings/:id', () => {
    it('sorts readings by date descending and slot order', async () => {
      // Insert intentionally out of order
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate2, slot: 'AFTER_DINNER', value: 140 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_DINNER', value: 155 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 95 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 145 });

      const res = await request(app)
        .get('/api/readings')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data.readings.map((r) => `${r.date}:${r.slot}`)).toEqual([
        `${pastDate1}:MORNING_FASTING`,
        `${pastDate1}:AFTER_LUNCH`,
        `${pastDate1}:AFTER_DINNER`,
        `${pastDate2}:AFTER_DINNER`,
      ]);
    });

    it('supports filtering by ?date=YYYY-MM-DD and rejects invalid date query', async () => {
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 95 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate2, slot: 'MORNING_FASTING', value: 102 });

      const filtered = await request(app)
        .get(`/api/readings?date=${pastDate1}`)
        .set('Cookie', userA.cookie);

      expect(filtered.status).toBe(200);
      expect(filtered.body.data.readings).toHaveLength(1);
      expect(filtered.body.data.readings[0].date).toBe(pastDate1);

      const invalid = await request(app)
        .get('/api/readings?date=2026-02-30')
        .set('Cookie', userA.cookie);
      expect(invalid.status).toBe(400);
    });

    it('returns 400 for invalid reading UUID and 404 when not found', async () => {
      const badId = await request(app)
        .get('/api/readings/not-a-uuid')
        .set('Cookie', userA.cookie);
      expect(badId.status).toBe(400);

      const missing = await request(app)
        .get(`/api/readings/${crypto.randomUUID()}`)
        .set('Cookie', userA.cookie);
      expect(missing.status).toBe(404);
    });
  });

  describe('PUT /api/readings/:id', () => {
    it('updates value in place without false duplicate conflict', async () => {
      const created = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 145 });

      const id = created.body.data.reading.id;
      const updated = await request(app)
        .put(`/api/readings/${id}`)
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 138 });

      expect(updated.status).toBe(200);
      expect(updated.body.data.reading.value).toBe(138);
    });

    it('applies validation rules and rejects duplicate slot or full target day on update', async () => {
      const first = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 95 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 145 });

      const firstId = first.body.data.reading.id;

      // Invalid glucose value
      const badVal = await request(app)
        .put(`/api/readings/${firstId}`)
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 700 });
      expect(badVal.status).toBe(400);
      expect(badVal.body.errors[0].message).toBe(
        'Enter a whole number between 40 and 600 mg/dl.'
      );

      // Duplicate slot conflict
      const dupSlot = await request(app)
        .put(`/api/readings/${firstId}`)
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 110 });
      expect(dupSlot.status).toBe(409);
      expect(dupSlot.body.message).toBe(
        'You already have an After lunch reading for this date.'
      );

      // Fill pastDate2 with 4 readings, then try moving first reading to pastDate2
      for (const slot of [
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_LUNCH',
        'AFTER_DINNER',
      ]) {
        await request(app)
          .post('/api/readings')
          .set('Cookie', userA.cookie)
          .send({ date: pastDate2, slot, value: 115 });
      }

      const fullDay = await request(app)
        .put(`/api/readings/${firstId}`)
        .set('Cookie', userA.cookie)
        .send({ date: pastDate2, slot: 'MORNING_FASTING', value: 110 });
      expect(fullDay.status).toBe(409);
      expect(fullDay.body.message).toBe('You can add only 4 readings per day.');
    });
  });

  describe('DELETE /api/readings/:id', () => {
    it('deletes an owned reading and returns 404 thereafter', async () => {
      const created = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'MORNING_FASTING', value: 98 });

      const id = created.body.data.reading.id;

      const del = await request(app)
        .delete(`/api/readings/${id}`)
        .set('Cookie', userA.cookie);
      expect(del.status).toBe(200);
      expect(del.body.success).toBe(true);

      const getAfter = await request(app)
        .get(`/api/readings/${id}`)
        .set('Cookie', userA.cookie);
      expect(getAfter.status).toBe(404);
    });
  });

  describe('User isolation', () => {
    it('prevents users from viewing, editing, or deleting another user readings', async () => {
      const createdA = await request(app)
        .post('/api/readings')
        .set('Cookie', userA.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 145 });
      const readingAId = createdA.body.data.reading.id;

      // User B can log the exact same date & slot independently
      const createdB = await request(app)
        .post('/api/readings')
        .set('Cookie', userB.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 118 });
      expect(createdB.status).toBe(201);

      // User B listing only returns their own reading
      const listB = await request(app)
        .get('/api/readings')
        .set('Cookie', userB.cookie);
      expect(listB.body.data.readings).toHaveLength(1);
      expect(listB.body.data.readings[0].id).toBe(createdB.body.data.reading.id);

      // User B cannot GET, PUT, or DELETE User A's reading
      const getRes = await request(app)
        .get(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie);
      const putRes = await request(app)
        .put(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie)
        .send({ date: pastDate1, slot: 'AFTER_LUNCH', value: 200 });
      const delRes = await request(app)
        .delete(`/api/readings/${readingAId}`)
        .set('Cookie', userB.cookie);

      expect(getRes.status).toBe(404);
      expect(putRes.status).toBe(404);
      expect(delRes.status).toBe(404);
    });
  });
});
