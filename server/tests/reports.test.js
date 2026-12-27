import request from 'supertest';
import app from '../src/app.js';
import {
  getDailyDateRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getTodayDateString,
  toDbDate,
} from '../src/utils/dateUtils.js';
import { clearRevokedTokens } from '../src/utils/tokenBlacklist.js';
import { closeDatabase, prisma, resetDatabase } from './helpers/testDb.js';
import { registerAndGetSession } from './helpers/authHelper.js';

const seedReading = async (userId, dateStr, slot, value) =>
  prisma.reading.create({
    data: {
      userId,
      date: toDbDate(dateStr),
      slot,
      value,
    },
  });

const getOffsetDateString = (daysOffset) => {
  const today = getTodayDateString();
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + daysOffset)).toISOString().slice(0, 10);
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

  it('handles January to December transition and leap/non-leap February rules', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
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

describe('Glucose Reports Integration Tests (/api/reports)', () => {
  let userA;
  let userB;

  beforeEach(async () => {
    clearRevokedTokens();
    await resetDatabase();
    userA = await registerAndGetSession(app, 'Aarav Mehta', 'aarav@example.com');
    userB = await registerAndGetSession(app, 'Diya Nair', 'diya@example.com');
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it('rejects unauthenticated requests to all report endpoints with 401', async () => {
    const responses = await Promise.all([
      request(app).get('/api/reports/daily?date=2026-10-15'),
      request(app).get('/api/reports/month-to-date?date=2026-10-15'),
      request(app).get('/api/reports/monthly?date=2026-10-15'),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it('returns correct daily min, max, 1-decimal average, slot ordering, and user isolation', async () => {
    // Inserted out of slot order: (95 + 130 + 146) / 3 = 123.666... -> 123.7
    await seedReading(userA.user.id, '2026-10-15', 'AFTER_DINNER', 146);
    await seedReading(userA.user.id, '2026-10-15', 'MORNING_FASTING', 95);
    await seedReading(userA.user.id, '2026-10-15', 'AFTER_BREAKFAST', 130);

    // Excluded (different date & different user)
    await seedReading(userA.user.id, '2026-10-14', 'MORNING_FASTING', 250);
    await seedReading(userB.user.id, '2026-10-15', 'AFTER_LUNCH', 400);

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Cookie', userA.cookie);

    expect(res.status).toBe(200);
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
  });

  it('enforces inclusive month-to-date boundaries and 1-decimal rounding', async () => {
    await seedReading(userA.user.id, '2026-09-30', 'AFTER_DINNER', 300);
    await seedReading(userA.user.id, '2026-10-16', 'MORNING_FASTING', 350);

    // (100 + 112 + 145 + 160) / 4 = 129.25 -> 129.3
    await seedReading(userA.user.id, '2026-10-01', 'MORNING_FASTING', 100);
    await seedReading(userA.user.id, '2026-10-07', 'AFTER_BREAKFAST', 112);
    await seedReading(userA.user.id, '2026-10-15', 'AFTER_LUNCH', 145);
    await seedReading(userA.user.id, '2026-10-15', 'AFTER_DINNER', 160);
    await seedReading(userB.user.id, '2026-10-10', 'AFTER_LUNCH', 500);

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
  });

  it('enforces inclusive previous month boundaries', async () => {
    await seedReading(userA.user.id, '2026-08-31', 'AFTER_DINNER', 320);
    await seedReading(userA.user.id, '2026-10-01', 'MORNING_FASTING', 310);

    // (90 + 120 + 151) / 3 = 120.333... -> 120.3
    await seedReading(userA.user.id, '2026-09-01', 'MORNING_FASTING', 90);
    await seedReading(userA.user.id, '2026-09-18', 'AFTER_LUNCH', 120);
    await seedReading(userA.user.id, '2026-09-30', 'AFTER_DINNER', 151);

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
  });

  it('handles January to December year transition via PostgreSQL query', async () => {
    await seedReading(userA.user.id, '2025-12-01', 'MORNING_FASTING', 100);
    await seedReading(userA.user.id, '2025-12-31', 'AFTER_DINNER', 140);
    await seedReading(userA.user.id, '2026-01-01', 'MORNING_FASTING', 300);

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

  it('handles leap-year February (29 days) via PostgreSQL query', async () => {
    await seedReading(userA.user.id, '2024-02-01', 'MORNING_FASTING', 110);
    await seedReading(userA.user.id, '2024-02-29', 'AFTER_DINNER', 130);
    await seedReading(userA.user.id, '2024-03-01', 'MORNING_FASTING', 400);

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

  it('returns count 0, null statistics, empty readings, and never NaN for empty reports', async () => {
    for (const endpoint of ['daily', 'month-to-date', 'monthly']) {
      const res = await request(app)
        .get(`/api/reports/${endpoint}?date=2026-10-15`)
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        highest: null,
        lowest: null,
        average: null,
        count: 0,
        readings: [],
      });
      expect(JSON.stringify(res.body)).not.toContain('NaN');
    }
  });

  it('validates date parameter and defaults to today when omitted', async () => {
    const defaultRes = await request(app)
      .get('/api/reports/daily')
      .set('Cookie', userA.cookie);
    expect(defaultRes.status).toBe(200);
    expect(defaultRes.body.data.startDate).toBe(getTodayDateString());

    const tomorrow = getOffsetDateString(1);
    for (const bad of ['?date=2026-02-30', '?date=', `?date=${tomorrow}`]) {
      const res = await request(app)
        .get(`/api/reports/daily${bad}`)
        .set('Cookie', userA.cookie);
      expect(res.status).toBe(400);
    }
  });

  describe('Glucose trends (GET /api/reports/trends)', () => {
    it('returns 401 when unauthenticated and 400 for invalid trend type', async () => {
      const unauth = await request(app).get('/api/reports/trends?type=daily&date=2026-10-15');
      expect(unauth.status).toBe(401);

      const badType = await request(app)
        .get('/api/reports/trends?type=yearly&date=2026-10-15')
        .set('Cookie', userA.cookie);
      expect(badType.status).toBe(400);
    });

    it('returns 7-day rolling averages ending on selected date with null gaps for missing days', async () => {
      // Excluded: before 7-day window & another user
      await seedReading(userA.user.id, '2026-10-08', 'MORNING_FASTING', 250);
      await seedReading(userB.user.id, '2026-10-12', 'AFTER_LUNCH', 400);

      // Included: Oct 10 (100, 121 -> 110.5), Oct 15 (95, 130, 146 -> 123.7)
      await seedReading(userA.user.id, '2026-10-10', 'MORNING_FASTING', 100);
      await seedReading(userA.user.id, '2026-10-10', 'AFTER_DINNER', 121);
      await seedReading(userA.user.id, '2026-10-15', 'MORNING_FASTING', 95);
      await seedReading(userA.user.id, '2026-10-15', 'AFTER_BREAKFAST', 130);
      await seedReading(userA.user.id, '2026-10-15', 'AFTER_DINNER', 146);

      const res = await request(app)
        .get('/api/reports/trends?type=daily&date=2026-10-15')
        .set('Cookie', userA.cookie);

      expect(res.status).toBe(200);
      expect(res.body.data).toMatchObject({
        type: 'daily',
        startDate: '2026-10-09',
        endDate: '2026-10-15',
        totalReadings: 5,
        hasData: true,
      });
      expect(res.body.data.points).toHaveLength(7);

      const byDate = Object.fromEntries(res.body.data.points.map((p) => [p.date, p]));
      expect(byDate['2026-10-09']).toMatchObject({ average: null, count: 0 });
      expect(byDate['2026-10-10']).toMatchObject({ average: 110.5, count: 2, lowest: 100, highest: 121 });
      expect(byDate['2026-10-12']).toMatchObject({ average: null, count: 0 });
      expect(byDate['2026-10-15']).toMatchObject({ average: 123.7, count: 3, lowest: 95, highest: 146 });
    });

    it('returns full month-to-date and previous-month series including leap-year February', async () => {
      await seedReading(userA.user.id, '2026-10-01', 'MORNING_FASTING', 102);
      const mtd = await request(app)
        .get('/api/reports/trends?type=month-to-date&date=2026-10-15')
        .set('Cookie', userA.cookie);

      expect(mtd.status).toBe(200);
      expect(mtd.body.data.startDate).toBe('2026-10-01');
      expect(mtd.body.data.endDate).toBe('2026-10-15');
      expect(mtd.body.data.points).toHaveLength(15);
      expect(mtd.body.data.points[0]).toMatchObject({ date: '2026-10-01', average: 102, count: 1 });
      expect(mtd.body.data.points[1]).toMatchObject({ date: '2026-10-02', average: null, count: 0 });

      const leap = await request(app)
        .get('/api/reports/trends?type=monthly&date=2024-03-31')
        .set('Cookie', userA.cookie);

      expect(leap.status).toBe(200);
      expect(leap.body.data.startDate).toBe('2024-02-01');
      expect(leap.body.data.endDate).toBe('2024-02-29');
      expect(leap.body.data.points).toHaveLength(29);
      expect(leap.body.data.hasData).toBe(false);
      expect(leap.body.data.totalReadings).toBe(0);
    });
  });
});
