import { Queue, Worker } from 'bullmq';
import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import {
  createBullMqRedisConnection,
  isRedisEnabled,
} from '../config/redis.js';
import { MAX_READINGS_PER_DAY } from '../utils/constants.js';
import { getTodayDateString, toDbDate } from '../utils/dateUtils.js';

export const REMINDER_QUEUE_NAME = 'sweety-daily-reminders';
export const REMINDER_JOB_NAME = 'daily-reading-reminder';

let reminderQueue = null;
let reminderWorker = null;
let queueConnection = null;
let workerConnection = null;

/**
 * Checks all PATIENT accounts and logs reminders for users with fewer than 4 readings on `date`.
 * Pure processor function — also callable directly in tests or CLI scripts.
 */
export const processDailyReminderJob = async ({ date } = {}) => {
  const targetDate = date || getTodayDateString();
  const dbDate = toDbDate(targetDate);

  const [patients, countsByUser] = await Promise.all([
    prisma.user.findMany({
      where: { role: 'PATIENT' },
      select: { id: true, name: true, email: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.reading.groupBy({
      by: ['userId'],
      where: { date: dbDate },
      _count: { _all: true },
    }),
  ]);

  const countMap = new Map();
  for (const row of countsByUser) {
    countMap.set(row.userId, row._count?._all ?? 0);
  }

  const reminders = [];

  for (const patient of patients) {
    const readingsCount = countMap.get(patient.id) || 0;
    if (readingsCount < MAX_READINGS_PER_DAY) {
      const missingCount = MAX_READINGS_PER_DAY - readingsCount;
      const entry = {
        userId: patient.id,
        name: patient.name,
        email: patient.email,
        date: targetDate,
        readingsCount,
        missingCount,
        message: `Reminder: ${patient.name} has logged ${readingsCount} of ${MAX_READINGS_PER_DAY} readings for ${targetDate} (${missingCount} remaining).`,
      };
      reminders.push(entry);
      console.info('[REMINDER]', entry.message);
    }
  }

  return {
    date: targetDate,
    checkedPatients: patients.length,
    remindersSent: reminders.length,
    reminders,
  };
};

const isBullMqEnabled = () => {
  const flag = process.env.BULLMQ_ENABLED;
  if (flag !== undefined && flag !== '') {
    return flag.toLowerCase() !== 'false';
  }
  return env.bullmqEnabled;
};

const getRedisMajorVersion = async (connection) => {
  try {
    const info = await connection.info('server');
    const match = info.match(/redis_version:(\d+)\.(\d+)\.(\d+)/);
    if (!match) {
      return { major: null, raw: 'unknown' };
    }
    return {
      major: Number.parseInt(match[1], 10),
      raw: `${match[1]}.${match[2]}.${match[3]}`,
    };
  } catch {
    return { major: null, raw: 'unknown' };
  }
};

export const startReminderScheduler = async () => {
  if (!isRedisEnabled() || !isBullMqEnabled()) {
    return { started: false, reason: 'disabled' };
  }

  try {
    queueConnection = createBullMqRedisConnection();
    await queueConnection.connect();

    const { major, raw } = await getRedisMajorVersion(queueConnection);
    if (major !== null && major < 5) {
      console.warn(
        `[BullMQ] Detected Redis ${raw}, but BullMQ requires Redis >= 5.0.0. Report caching remains active; run "npm run jobs:reminders" manually or use Redis 7 (Docker/WSL/Memurai) for scheduled BullMQ jobs.`
      );
      await stopReminderScheduler();
      return { started: false, reason: `redis-version-${raw}` };
    }

    workerConnection = createBullMqRedisConnection();
    await workerConnection.connect();

    reminderQueue = new Queue(REMINDER_QUEUE_NAME, {
      connection: queueConnection,
      defaultJobOptions: {
        removeOnComplete: 20,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    });

    reminderQueue.on('error', (err) => {
      console.warn(`[BullMQ] Queue error: ${err.message}`);
    });

    reminderWorker = new Worker(
      REMINDER_QUEUE_NAME,
      async (job) => processDailyReminderJob(job.data || {}),
      {
        connection: workerConnection,
        concurrency: 1,
      }
    );

    reminderWorker.on('error', (err) => {
      console.warn(`[BullMQ] Worker error: ${err.message}`);
    });

    reminderWorker.on('failed', (job, err) => {
      console.error(
        `[BullMQ] Reminder job ${job?.id || 'unknown'} failed:`,
        err.message
      );
    });

    await reminderQueue.upsertJobScheduler(
      'daily-reminder-schedule',
      {
        pattern: env.reminderCron,
        tz: env.appTimezone,
      },
      {
        name: REMINDER_JOB_NAME,
        data: {},
      }
    );

    console.log(
      `[BullMQ] Daily reminder job scheduled (${env.reminderCron}, tz: ${env.appTimezone})`
    );
    return { started: true };
  } catch (error) {
    console.warn(
      `[BullMQ] Reminder scheduler skipped (Redis unavailable): ${error.message}`
    );
    await stopReminderScheduler();
    return { started: false, reason: error.message };
  }
};

export const enqueueReminderJob = async ({ date } = {}) => {
  if (!reminderQueue) {
    return processDailyReminderJob({ date });
  }
  const job = await reminderQueue.add(REMINDER_JOB_NAME, { date });
  return { jobId: job.id, queued: true };
};

export const stopReminderScheduler = async () => {
  if (reminderWorker) {
    const worker = reminderWorker;
    reminderWorker = null;
    await worker.close().catch(() => {});
  }
  if (reminderQueue) {
    const queue = reminderQueue;
    reminderQueue = null;
    await queue.close().catch(() => {});
  }
  if (workerConnection) {
    const conn = workerConnection;
    workerConnection = null;
    await conn.quit().catch(() => conn.disconnect());
  }
  if (queueConnection) {
    const conn = queueConnection;
    queueConnection = null;
    await conn.quit().catch(() => conn.disconnect());
  }
};
