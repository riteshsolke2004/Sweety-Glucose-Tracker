import dotenv from 'dotenv';
import prisma, { disconnectDatabase } from '../config/prisma.js';

dotenv.config();

const verifyDatabase = async () => {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set in server/.env.');
    process.exitCode = 1;
    return;
  }

  try {
    await prisma.$connect();

    const [info] = await prisma.$queryRaw`
      SELECT current_database() AS database_name, current_schema() AS schema_name
    `;
    console.log(
      `Database connected: ${info.database_name} (schema: ${info.schema_name})`
    );

    const tables = await prisma.$queryRaw`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('users', 'readings')
      ORDER BY table_name
    `;
    console.log(
      'Tables found:',
      tables.length ? tables.map((t) => t.table_name).join(', ') : 'none (run migrations first)'
    );

    const checks = await prisma.$queryRaw`
      SELECT conname, pg_get_constraintdef(oid) AS definition
      FROM pg_constraint
      WHERE conname = 'readings_value_range_check'
    `;
    if (checks.length > 0) {
      console.log(`Check constraint verified: ${checks[0].conname} -> ${checks[0].definition}`);
    } else {
      console.warn('Check constraint readings_value_range_check not found yet.');
    }
  } catch (error) {
    console.error('Database connectivity check failed:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

verifyDatabase();
