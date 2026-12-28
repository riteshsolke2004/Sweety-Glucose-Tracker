import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { ensureRedisConnected } from '../src/config/redis.js';
import { processDailyReminderJob } from '../src/jobs/reminderJob.js';
import {
  buildReportCacheKey,
  invalidateUserReportCache,
} from '../src/utils/cache.js';
import { toDbDate } from '../src/utils/dateUtils.js';
import { clearRevokedTokens } from '../src/utils/tokenBlacklist.js';
import { closeDatabase, prisma, resetDatabase } from './helpers/testDb.js';
import { extractCookiePair } from './helpers/authHelper.js';

const registerUser = async ({ name, email, role = 'PATIENT' }) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'StrongPassword123!',
    role,
  });
  return {
    res,
    user: res.body.data?.user,
    cookie: extractCookiePair(res.headers['set-cookie']),
  };
};

describe('Redis Caching, BullMQ Reminder Job, and Doctor Role', () => {
  let patientA;
  let patientB;
  let doctor;
  const testDate = '2026-10-15';

  beforeEach(async () => {
    clearRevokedTokens();
    await resetDatabase();

    patientA = await registerUser({
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      role: 'PATIENT',
    });
    patientB = await registerUser({
      name: 'Diya Nair',
      email: 'diya@example.com',
      role: 'PATIENT',
    });
    doctor = await registerUser({
      name: 'Dr. Ananya Rao',
      email: 'ananya@example.com',
      role: 'DOCTOR',
    });

    await invalidateUserReportCache(patientA.user.id);
    await invalidateUserReportCache(patientB.user.id);
  });

  afterAll(async () => {
    await invalidateUserReportCache(patientA?.user?.id || '');
    await invalidateUserReportCache(patientB?.user?.id || '');
    await closeDatabase();
  });

  describe('Redis report caching & invalidation', () => {
    it('caches report responses in Redis and invalidates only that user cache on reading changes', async () => {
      const redis = await ensureRedisConnected();
      if (!redis) {
        console.warn('Skipping live Redis cache assertions (Redis unavailable).');
        return;
      }

      await request(app)
        .post('/api/readings')
        .set('Cookie', patientA.cookie)
        .send({ date: testDate, slot: 'MORNING_FASTING', value: 98 });

      await request(app)
        .post('/api/readings')
        .set('Cookie', patientB.cookie)
        .send({ date: testDate, slot: 'MORNING_FASTING', value: 112 });

      const keyA = buildReportCacheKey(patientA.user.id, 'daily', testDate);
      const keyB = buildReportCacheKey(patientB.user.id, 'daily', testDate);

      expect(await redis.get(keyA)).toBeNull();
      expect(await redis.get(keyB)).toBeNull();

      // Fetch populates cache for both users
      const firstA = await request(app)
        .get(`/api/reports/daily?date=${testDate}`)
        .set('Cookie', patientA.cookie);
      const firstB = await request(app)
        .get(`/api/reports/daily?date=${testDate}`)
        .set('Cookie', patientB.cookie);

      expect(firstA.status).toBe(200);
      expect(firstB.status).toBe(200);
      expect(await redis.get(keyA)).not.toBeNull();
      expect(await redis.get(keyB)).not.toBeNull();

      // Adding a reading for Patient A invalidates A's cache, keeping B's intact
      await request(app)
        .post('/api/readings')
        .set('Cookie', patientA.cookie)
        .send({ date: testDate, slot: 'AFTER_LUNCH', value: 142 });

      expect(await redis.get(keyA)).toBeNull();
      expect(await redis.get(keyB)).not.toBeNull();

      // Re-fetch returns updated average (98 + 142) / 2 = 120
      const updatedA = await request(app)
        .get(`/api/reports/daily?date=${testDate}`)
        .set('Cookie', patientA.cookie);
      expect(updatedA.body.data.average).toBe(120);
      expect(updatedA.body.data.count).toBe(2);
    });
  });

  describe('BullMQ daily reminder job processor', () => {
    it('logs reminders only for PATIENT accounts with fewer than 4 readings on the date', async () => {
      const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});

      try {
        // Patient A logs all 4 readings -> NO reminder
        await prisma.reading.createMany({
          data: [
            'MORNING_FASTING',
            'AFTER_BREAKFAST',
            'AFTER_LUNCH',
            'AFTER_DINNER',
          ].map((slot, idx) => ({
            userId: patientA.user.id,
            date: toDbDate(testDate),
            slot,
            value: 100 + idx * 10,
          })),
        });

        // Patient B logs only 1 reading -> reminder with 3 remaining
        await prisma.reading.create({
          data: {
            userId: patientB.user.id,
            date: toDbDate(testDate),
            slot: 'MORNING_FASTING',
            value: 104,
          },
        });

        const summary = await processDailyReminderJob({ date: testDate });

        expect(summary.date).toBe(testDate);
        expect(summary.checkedPatients).toBe(2); // Excludes DOCTOR user
        expect(summary.remindersSent).toBe(1);
        expect(summary.reminders[0]).toMatchObject({
          userId: patientB.user.id,
          readingsCount: 1,
          missingCount: 3,
        });
        expect(infoSpy).toHaveBeenCalledTimes(1);
      } finally {
        infoSpy.mockRestore();
      }
    });
  });

  describe('Doctor role & patient assignment RBAC', () => {
    it('blocks PATIENT users from accessing /api/doctor endpoints with 403', async () => {
      const res = await request(app)
        .get('/api/doctor/patients')
        .set('Cookie', patientA.cookie);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('lets DOCTOR assign patients, view assigned reports/trends, blocks unassigned patients, and handles unassign', async () => {
      await request(app)
        .post('/api/readings')
        .set('Cookie', patientA.cookie)
        .send({ date: testDate, slot: 'MORNING_FASTING', value: 96 });
      await request(app)
        .post('/api/readings')
        .set('Cookie', patientA.cookie)
        .send({ date: testDate, slot: 'AFTER_LUNCH', value: 145 });

      // Unassigned patient access is blocked (403)
      const blocked = await request(app)
        .get(`/api/doctor/patients/${patientA.user.id}/reports/daily?date=${testDate}`)
        .set('Cookie', doctor.cookie);
      expect(blocked.status).toBe(403);

      // Assign Patient A
      const assignRes = await request(app)
        .post('/api/doctor/patients/assign')
        .set('Cookie', doctor.cookie)
        .send({ patientEmail: patientA.user.email });
      expect(assignRes.status).toBe(201);

      // Duplicate assignment -> 409
      const dupAssign = await request(app)
        .post('/api/doctor/patients/assign')
        .set('Cookie', doctor.cookie)
        .send({ patientEmail: patientA.user.email });
      expect(dupAssign.status).toBe(409);

      // Cannot assign a doctor account -> 400
      const assignDoctor = await request(app)
        .post('/api/doctor/patients/assign')
        .set('Cookie', doctor.cookie)
        .send({ patientEmail: doctor.user.email });
      expect(assignDoctor.status).toBe(400);

      // List assigned patients shows Aarav only
      const listRes = await request(app)
        .get('/api/doctor/patients')
        .set('Cookie', doctor.cookie);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.patients).toHaveLength(1);
      expect(listRes.body.data.patients[0].id).toBe(patientA.user.id);

      // Doctor views assigned patient's daily report & trends
      const dailyRes = await request(app)
        .get(`/api/doctor/patients/${patientA.user.id}/reports/daily?date=${testDate}`)
        .set('Cookie', doctor.cookie);
      expect(dailyRes.status).toBe(200);
      expect(dailyRes.body.data).toMatchObject({
        highest: 145,
        lowest: 96,
        average: 120.5,
        count: 2,
      });

      const trendsRes = await request(app)
        .get(`/api/doctor/patients/${patientA.user.id}/reports/trends?type=daily&date=${testDate}`)
        .set('Cookie', doctor.cookie);
      expect(trendsRes.status).toBe(200);
      expect(trendsRes.body.data.hasData).toBe(true);

      // Unassigned Patient B still blocked
      const blockedB = await request(app)
        .get(`/api/doctor/patients/${patientB.user.id}/reports/daily?date=${testDate}`)
        .set('Cookie', doctor.cookie);
      expect(blockedB.status).toBe(403);

      // Remove assignment revokes access while preserving patient readings
      const removeRes = await request(app)
        .delete(`/api/doctor/patients/${patientA.user.id}`)
        .set('Cookie', doctor.cookie);
      expect(removeRes.status).toBe(200);

      const afterRemove = await request(app)
        .get(`/api/doctor/patients/${patientA.user.id}/reports/daily?date=${testDate}`)
        .set('Cookie', doctor.cookie);
      expect(afterRemove.status).toBe(403);

      const stillExists = await prisma.reading.count({
        where: { userId: patientA.user.id },
      });
      expect(stillExists).toBe(2);
    });
  });
});
