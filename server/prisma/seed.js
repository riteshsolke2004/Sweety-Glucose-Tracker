import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

const DEMO_EMAIL = (process.env.SEED_DEMO_EMAIL || 'demo@sweety.local')
  .trim()
  .toLowerCase();
const DEMO_NAME = process.env.SEED_DEMO_NAME || 'Demo Patient';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'DemoPass123!';

const DEMO_DOCTOR_EMAIL = (process.env.SEED_DOCTOR_EMAIL || 'doctor@sweety.local')
  .trim()
  .toLowerCase();
const DEMO_DOCTOR_NAME = process.env.SEED_DOCTOR_NAME || 'Dr. Ananya Rao';
const DEMO_DOCTOR_PASSWORD = process.env.SEED_DOCTOR_PASSWORD || 'DoctorPass123!';

const formatDateUtc = (date) => date.toISOString().slice(0, 10);

const toDbDate = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);

const buildSeedReadings = (userId) => {
  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  // Sample pattern spanning 21 days ending today (leaves intentional gap days for trend visualization)
  const slots = [
    { slot: 'MORNING_FASTING', values: [94, 98, 92, 104, 96, 101, 95] },
    { slot: 'AFTER_BREAKFAST', values: [128, 136, 124, 142, 131, 138, 129] },
    { slot: 'AFTER_LUNCH', values: [144, 152, 139, 160, 147, 150, 142] },
    { slot: 'AFTER_DINNER', values: [134, 141, 129, 149, 136, 145, 133] },
  ];

  const records = [];

  for (let offset = 20; offset >= 0; offset -= 1) {
    // Skip two days to demonstrate gap handling in charts
    if (offset === 4 || offset === 12) {
      continue;
    }

    const dayDate = new Date(todayUtc - offset * 24 * 60 * 60 * 1000);
    const dbDate = toDbDate(formatDateUtc(dayDate));
    const idx = offset % 7;

    // Keep today partial (3 of 4) so "Add" slot button can be demoed immediately
    const slotLimit = offset === 0 ? 3 : 4;

    for (let s = 0; s < slotLimit; s += 1) {
      records.push({
        userId,
        date: dbDate,
        slot: slots[s].slot,
        value: slots[s].values[idx],
      });
    }
  }

  return records;
};

const seed = async () => {
  console.log('Seeding Sweety database with demo data...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  const readings = buildSeedReadings(user.id);
  const result = await prisma.reading.createMany({
    data: readings,
    skipDuplicates: true,
  });

  const doctorPasswordHash = await bcrypt.hash(DEMO_DOCTOR_PASSWORD, 10);
  const doctor = await prisma.user.upsert({
    where: { email: DEMO_DOCTOR_EMAIL },
    update: {},
    create: {
      name: DEMO_DOCTOR_NAME,
      email: DEMO_DOCTOR_EMAIL,
      passwordHash: doctorPasswordHash,
      role: 'DOCTOR',
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  await prisma.doctorPatient.upsert({
    where: {
      doctorId_patientId: {
        doctorId: doctor.id,
        patientId: user.id,
      },
    },
    update: {},
    create: {
      doctorId: doctor.id,
      patientId: user.id,
    },
  });

  console.log(`Demo patient ready: ${user.email} (${user.name})`);
  console.log(`Inserted ${result.count} new reading(s) (existing slots preserved).`);
  console.log(`Demo doctor ready: ${doctor.email} (${doctor.name}) -> assigned to ${user.email}`);
};

seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
