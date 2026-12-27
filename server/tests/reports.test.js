import crypto from 'node:crypto';
import { jest } from '@jest/globals';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-for-sweety-reports-suite-123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_COOKIE_NAME = 'sweety_token';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_TIMEZONE = 'Asia/Kolkata';

const usersById = new Map();
const usersByEmail = new Map();
const readingsById = new Map();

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

const matchesWhere = (record, where = {}) => {
  if (where.userId && record.userId !== where.userId) {
    return false;
  }
  if (where.date) {
    const rDate = dateKey(record.date);
    if (where.date instanceof Date || typeof where.date === 'string') {
      if (rDate !== dateKey(where.date)) {
        return false;
      }
    } else if (typeof where.date === 'object') {
      if (where.date.gte && rDate < dateKey(where.date.gte)) {
        return false;
      }
      if (where.date.lte && rDate > dateKey(where.date.lte)) {
        return false;
      }
    }
  }
  return true;
};

const readingDelegate = {
  aggregate: jest.fn(async ({ where }) => {
    const matched = [];
    for (const r of readingsById.values()) {
      if (matchesWhere(r, where)) {
        matched.push(r);
      }
    }

    if (matched.length === 0) {
      return {
        _max: { value: null },
        _min: { value: null },
        _avg: { value: null },
        _count: { _all: 0 },
      };
    }

    const values = matched.map((r) => r.value);
    const sum = values.reduce((acc, v) => acc + v, 0);

    return {
      _max: { value: Math.max(...values) },
      _min: { value: Math.min(...values) },
      _avg: { value: sum / values.length },
      _count: { _all: matched.length },
    };
  }),
  findMany: jest.fn(async ({ where, select }) => {
    const matched = [];
    for (const r of readingsById.values()) {
      if (matchesWhere(r, where)) {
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
  $connect: jest.fn(async () => {}),
  $disconnect: jest.fn(async () => {}),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({
  default: mockPrisma,
  connectDatabase: mockPrisma.$connect,
  disconnectDatabase: mockPrisma.$disconnect,
}));

const { default: app } = await import('../src/app.js');
const {
  getDailyDateRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayDateString,
  toDbDate,
} = await import('../src/utils/dateUtils.js');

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

let seq = 0;
const seedReading = (userId, dateStr, slot, value) => {
  seq += 1;
  const now = new Date(Date.now() + seq);
  const record = {
    id: crypto.randomUUID(),
    userId,
    date: toDbDate(dateStr),
    slot,
    value,
    createdAt: now,
    updatedAt: now,
  };
  readingsById.set(record.id, record);
  return record;
};

const getOffsetDateString = (daysOffset) => {
  const today = getTodayDateString();
  const [y, m, d] = today.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysOffset));
  return dt.toISOString().slice(0, 10);
};

describe('Date Range Utilities', () => {
  it('calculates daily, month-to-date, and previous month bounds accurately', () => {
    expect(getDailyDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
    });
    expect(getMonthToDateRange('2026-10-15')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(getPreviousMonthRange('2026-10-15')).toEqual({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
    });
  });

  it('handles January to December year transition', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
  });

  it('handles February leap years, non-leap years, and century rules', () => {
    expect(getPreviousMonthRange('2024-03-31')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    });
    expect(getPreviousMonthRange('2026-03-31')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    });
    expect(getPreviousMonthRange('2000-03-10')).toEqual({
      startDate: '2000-02-01',
      endDate: '2000-02-29',
    });
    expect(getPreviousMonthRange('1900-03-10')).toEqual({
      startDate: '1900-02-01',
      endDate: '1900-02-28',
    });
  });
});

describe('Glucose Report APIs (/api/reports)', () => {
  let userA;
  let userB;

  beforeEach(async () => {
    usersById.clear();
    usersByEmail.clear();
    readingsById.clear();
    seq = 0;
    jest.clearAllMocks();

    userA = await registerAndGetSession('Aarav Mehta', 'aarav@example.com');
    userB = await registerAndGetSession('Diya Nair', 'diya@example.com');
  });

  describe('Authentication', () => {
    it('rejects unauthenticated requests to all report endpoints with 401', async () => {
      const responses = await Promise.all([
        request(app).get('/api/reports/daily?date=2026-10-15'),
        request(app).get('/api/reports/month-to-date?date=2026-10-15'),
        request(app).get('/api/reports/monthly?date=2026-10-15'),
      ]);

      for (const res of responses) {
        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
      }
    });
  });

  describe('Daily report (GET /api/reports/daily)', () => {
    it('returns stats rounded to 1 decimal and readings ordered by time slot', async () => {
      // Inserted intentionally out of slot order: (95 + 130 + 146) / 3 = 123.666... -> 123.7
      seedReading(userA.user.id, '2026-10-15', 'AFTER_DINNER', 146);
      seedReading(userA.user.id, '2026-10-15', 'MORNING_FASTING', 95);
      seedReading(userA.user.id, '2026-10-15', 'AFTER_BREAKFAST', 130);

      // Should be excluded (different date & different user)
      seedReading(userA.user.id, '2026-10-14', 'MORNING_FASTING', 250);
      seedReading(userB.user.id, '2026-10-15', 'AFTER_LUNCH', 400);

      const res = await request(app)
        .get('/api/reports/daily?date=2026-10-15')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        startDate: '2026-10-15',
        endDate: '2026-10-15',
        highest: 146,
        lowest: 95,
        average: 123.7,
        count: 3,
      });
      expect(res.body.data.readings.map((r) => r.slot)).toEqual([
        'MORNING_FASTING',
        'AFTER_BREAKFAST',
        'AFTER_DINNER',
      ]);
      expect(mockPrisma.reading.aggregate).toHaveBeenCalledTimes(1);
    });
  });

  describe('Month-to-date report (GET /api/reports/month-to-date)', () => {
    it('uses inclusive boundaries from 1st of month through selected date', async () => {
      // Excluded: before month start & after selected date
      seedReading(userA.user.id, '2026-09-30', 'AFTER_DINNER', 300);
      seedReading(userA.user.id, '2026-10-16', 'MORNING_FASTING', 350);

      // Included: (100 + 112 + 145 + 160) / 4 = 129.25 -> 129.3
      seedReading(userA.user.id, '2026-10-01', 'MORNING_FASTING', 100);
      seedReading(userA.user.id, '2026-10-07', 'AFTER_BREAKFAST', 112);
      seedReading(userA.user.id, '2026-10-15', 'AFTER_LUNCH', 145);
      seedReading(userA.user.id, '2026-10-15', 'AFTER_DINNER', 160);

      // Excluded: another user
      seedReading(userB.user.id, '2026-10-10', 'AFTER_LUNCH', 500);

      const res = await request(app)
        .get('/api/reports/month-to-date?date=2026-10-15')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        startDate: '2026-10-01',
        endDate: '2026-10-15',
        highest: 160,
        lowest: 100,
        average: 129.3,
        count: 4,
      });
      expect(res.body.data.readings).toHaveLength(4);
    });
  });

  describe('Monthly report (GET /api/reports/monthly)', () => {
    it('returns previous calendar month stats with inclusive boundaries', async () => {
      // Excluded: August & October
      seedReading(userA.user.id, '2026-08-31', 'AFTER_DINNER', 320);
      seedReading(userA.user.id, '2026-10-01', 'MORNING_FASTING', 310);

      // Included September: (90 + 120 + 151) / 3 = 120.333... -> 120.3
      seedReading(userA.user.id, '2026-09-01', 'MORNING_FASTING', 90);
      seedReading(userA.user.id, '2026-09-18', 'AFTER_LUNCH', 120);
      seedReading(userA.user.id, '2026-09-30', 'AFTER_DINNER', 151);

      const res = await request(app)
        .get('/api/reports/monthly?date=2026-10-15')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        startDate: '2026-09-01',
        endDate: '2026-09-30',
        highest: 151,
        lowest: 90,
        average: 120.3,
        count: 3,
      });
      expect(res.body.data.readings).toHaveLength(3);
    });

    it('handles January to December year transition via API', async () => {
      seedReading(userA.user.id, '2025-12-01', 'MORNING_FASTING', 100);
      seedReading(userA.user.id, '2025-12-31', 'AFTER_DINNER', 140);
      seedReading(userA.user.id, '2026-01-01', 'MORNING_FASTING', 300);

      const res = await request(app)
        .get('/api/reports/monthly?date=2026-01-15')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        startDate: '2025-12-01',
        endDate: '2025-12-31',
        highest: 140,
        lowest: 100,
        average: 120,
        count: 2,
      });
    });

    it('handles leap-year February (29 days) via API', async () => {
      seedReading(userA.user.id, '2024-02-01', 'MORNING_FASTING', 110);
      seedReading(userA.user.id, '2024-02-29', 'AFTER_DINNER', 130);
      seedReading(userA.user.id, '2024-03-01', 'MORNING_FASTING', 400);

      const res = await request(app)
        .get('/api/reports/monthly?date=2024-03-31')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        startDate: '2024-02-01',
        endDate: '2024-02-29',
        highest: 130,
        lowest: 110,
        average: 120,
        count: 2,
      });
    });
  });

  describe('Empty data and validation', () => {
    it('returns count 0, null statistics, empty readings, and never NaN when no data exists', async () => {
      for (const endpoint of ['daily', 'month-to-date', 'monthly']) {
        const res = await request(app)
          .get(`/api/reports/${endpoint}?date=2026-10-15`)
          .set('Cookie', userA.cookie);

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(0);
        expect(res.body.data.highest).toBeNull();
        expect(res.body.data.lowest).toBeNull();
        expect(res.body.data.average).toBeNull();
        expect(res.body.data.readings).toEqual([]);
        expect(JSON.stringify(res.body)).not.toContain('NaN');
      }
    });

    it('defaults to today in configured timezone when ?date is omitted', async () => {
      const today = getTodayDateString();
      const res = await request(app)
        .get('/api/reports/daily')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data.startDate).toBe(today);
      expect(res.body.data.endDate).toBe(today);
    });

    it('rejects invalid calendar dates, empty date, and future dates', async () => {
      const tomorrow = getOffsetDateString(1);
      for (const badQuery of ['?date=2026-02-30', '?date=2025-02-29', '?date=', `?date=${tomorrow}`]) {
        const res = await request(app)
          .get(`/api/reports/daily${badQuery}`)
          .set('Cookie', userA.cookie);

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }
    });
  });
});
