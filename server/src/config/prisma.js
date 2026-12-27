import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

const createPrismaClient = () =>
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

const prisma = globalForPrisma.__sweetyPrisma || createPrismaClient();

if (env.nodeEnv !== 'production') {
  globalForPrisma.__sweetyPrisma = prisma;
}

export const connectDatabase = async () => {
  await prisma.$connect();
};

export const disconnectDatabase = async () => {
  await prisma.$disconnect();
};

export default prisma;
