import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');
const testEnvPath = path.join(serverRoot, '.env.test');

if (fs.existsSync(testEnvPath)) {
  dotenv.config({ path: testEnvPath, override: false });
}

process.env.NODE_ENV = 'test';
process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-only-jwt-secret-key-for-sweety-suite-123456';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
process.env.JWT_COOKIE_NAME = process.env.JWT_COOKIE_NAME || 'sweety_token';
process.env.COOKIE_SAME_SITE = process.env.COOKIE_SAME_SITE || 'lax';
process.env.BCRYPT_SALT_ROUNDS = process.env.BCRYPT_SALT_ROUNDS || '4';
process.env.REDIS_ENABLED = process.env.REDIS_ENABLED || 'true';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
process.env.BULLMQ_ENABLED = 'false';

const testDbUrl = process.env.TEST_DATABASE_URL || '';
if (!testDbUrl) {
  throw new Error(
    'TEST_DATABASE_URL is missing. Copy server/.env.test.example to server/.env.test and set TEST_DATABASE_URL to an isolated database (e.g. sweety_test_db).'
  );
}

let parsedDbName = '';
try {
  const parsed = new URL(testDbUrl);
  parsedDbName = parsed.pathname.replace(/^\//, '').split('/')[0];
} catch {
  throw new Error('TEST_DATABASE_URL is not a valid PostgreSQL connection URL.');
}

if (!/test/i.test(parsedDbName)) {
  throw new Error(
    `Refusing to run tests against database "${parsedDbName}". The test database name must contain "test" (e.g. sweety_test_db) to protect development and production data.`
  );
}

// Point Prisma strictly at the isolated test database for this Jest process
process.env.DATABASE_URL = testDbUrl;
