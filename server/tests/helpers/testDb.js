import prisma, { disconnectDatabase } from '../../src/config/prisma.js';
import { closeRedisConnection } from '../../src/config/redis.js';

export const assertTestDatabase = async () => {
  const [row] = await prisma.$queryRaw`SELECT current_database() AS db_name`;
  const dbName = row?.db_name || '';

  if (!/test/i.test(dbName)) {
    throw new Error(
      `Refusing to truncate database "${dbName}". Connected database must be an isolated test database.`
    );
  }

  return dbName;
};

export const resetDatabase = async () => {
  await assertTestDatabase();
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "doctor_patients", "readings", "users" RESTART IDENTITY CASCADE;'
  );
};

export const closeDatabase = async () => {
  await Promise.allSettled([closeRedisConnection(), disconnectDatabase()]);
};

export { prisma };
