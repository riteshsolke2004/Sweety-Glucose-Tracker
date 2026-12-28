import app from './app.js';
import { env } from './config/env.js';
import { disconnectDatabase } from './config/prisma.js';
import { closeRedisConnection } from './config/redis.js';
import {
  startReminderScheduler,
  stopReminderScheduler,
} from './jobs/reminderJob.js';

if (!env.jwtSecret) {
  console.warn(
    'Warning: JWT_SECRET is not set in server/.env. Auth endpoints will fail until it is configured.'
  );
}

const server = app.listen(env.port, '0.0.0.0', async () => {
  console.log(
    `Sweety API server running in ${env.nodeEnv} mode on http://0.0.0.0:${env.port}`
  );
  console.log(`Health check: http://0.0.0.0:${env.port}/api/health`);

  await startReminderScheduler();
});

const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    await Promise.allSettled([
      stopReminderScheduler(),
      closeRedisConnection(),
      disconnectDatabase(),
    ]);
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use.`);
  } else {
    console.error('Failed to start server:', error);
  }
  process.exit(1);
});
