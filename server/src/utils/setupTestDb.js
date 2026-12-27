import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');
const testEnvPath = path.join(serverRoot, '.env.test');

if (fs.existsSync(testEnvPath)) {
  dotenv.config({ path: testEnvPath, override: false });
} else {
  dotenv.config({ path: path.join(serverRoot, '.env') });
}

const getTestDatabaseUrl = () => {
  if (process.env.TEST_DATABASE_URL) {
    return process.env.TEST_DATABASE_URL;
  }

  throw new Error(
    'TEST_DATABASE_URL is not set. Copy server/.env.test.example to server/.env.test first.'
  );
};

const extractDbName = (connectionUrl) => {
  const parsed = new URL(connectionUrl);
  return parsed.pathname.replace(/^\//, '').split('/')[0];
};

const buildMaintenanceUrl = (connectionUrl) => {
  const parsed = new URL(connectionUrl);
  parsed.pathname = '/postgres';
  parsed.search = '';
  return parsed.toString();
};

const quoteIdentifier = (identifier) => `"${identifier.replaceAll('"', '""')}"`;

const run = async () => {
  const testDbUrl = getTestDatabaseUrl();
  const testDbName = extractDbName(testDbUrl);

  if (!/test/i.test(testDbName)) {
    throw new Error(
      `Refusing to setup "${testDbName}". Test database name must contain "test".`
    );
  }

  const maintenanceUrl = buildMaintenanceUrl(testDbUrl);
  const adminPrisma = new PrismaClient({
    datasources: { db: { url: maintenanceUrl } },
  });

  try {
    const existing = await adminPrisma.$queryRaw`
      SELECT 1 FROM pg_database WHERE datname = ${testDbName}
    `;

    if (existing.length === 0) {
      await adminPrisma.$executeRawUnsafe(
        `CREATE DATABASE ${quoteIdentifier(testDbName)}`
      );
      console.log(`Created isolated test database: ${testDbName}`);
    } else {
      console.log(`Isolated test database already exists: ${testDbName}`);
    }
  } finally {
    await adminPrisma.$disconnect();
  }

  const prismaBin = path.join(
    serverRoot,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'prisma.cmd' : 'prisma'
  );

  execFileSync(prismaBin, ['migrate', 'deploy'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      DATABASE_URL: testDbUrl,
    },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  const verifyPrisma = new PrismaClient({
    datasources: { db: { url: testDbUrl } },
  });

  try {
    const [info] = await verifyPrisma.$queryRaw`
      SELECT current_database() AS database_name
    `;
    const checks = await verifyPrisma.$queryRaw`
      SELECT conname
      FROM pg_constraint
      WHERE conname = 'readings_value_range_check'
    `;
    console.log(`Verified test database: ${info.database_name}`);
    console.log(
      checks.length > 0
        ? 'Verified constraint: readings_value_range_check'
        : 'Warning: readings_value_range_check not found'
    );
  } finally {
    await verifyPrisma.$disconnect();
  }
};

run().catch((error) => {
  console.error('Failed to setup test database:', error.message);
  process.exit(1);
});
