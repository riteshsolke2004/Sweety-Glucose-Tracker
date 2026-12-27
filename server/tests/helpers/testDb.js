import prisma, { disconnectDatabase } from '../../src/config/prisma.js';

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
    'TRUNCATE TABLE "readings", "users" RESTART IDENTITY CASCADE;'
  );
};

export const closeDatabase = async () => {
  await disconnectDatabase();
};

export { prisma };
