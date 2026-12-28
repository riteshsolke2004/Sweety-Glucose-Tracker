import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { SLOT_LABELS } from '../utils/constants.js';
import {
  formatDbDate,
  getRollingSevenDayRange,
  getTodayDateString,
  toDbDate,
} from '../utils/dateUtils.js';

const roundToOneDecimal = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 10) / 10;
};

/**
 * Ensures the given patient is explicitly assigned to the authenticated doctor.
 */
export const assertPatientAssignedToDoctor = async (doctorId, patientId) => {
  const assignment = await prisma.doctorPatient.findUnique({
    where: {
      doctorId_patientId: {
        doctorId,
        patientId,
      },
    },
    select: {
      id: true,
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  if (!assignment || assignment.patient.role !== 'PATIENT') {
    throw new AppError(403, 'You are not assigned to this patient.');
  }

  return assignment.patient;
};

export const listAssignedPatients = async (doctorId) => {
  const today = getTodayDateString();
  const todayDbDate = toDbDate(today);
  const { startDate, endDate } = getRollingSevenDayRange(today);

  const assignments = await prisma.doctorPatient.findMany({
    where: { doctorId },
    select: {
      id: true,
      createdAt: true,
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (assignments.length === 0) {
    return [];
  }

  const patientIds = assignments.map((a) => a.patient.id);

  const [todayCounts, sevenDayStats, latestReadings] = await Promise.all([
    prisma.reading.groupBy({
      by: ['userId'],
      where: {
        userId: { in: patientIds },
        date: todayDbDate,
      },
      _count: { _all: true },
    }),
    prisma.reading.groupBy({
      by: ['userId'],
      where: {
        userId: { in: patientIds },
        date: {
          gte: toDbDate(startDate),
          lte: toDbDate(endDate),
        },
      },
      _avg: { value: true },
      _count: { _all: true },
    }),
    prisma.reading.findMany({
      where: { userId: { in: patientIds } },
      select: {
        userId: true,
        date: true,
        slot: true,
        value: true,
        createdAt: true,
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    }),
  ]);

  const todayCountMap = new Map(
    todayCounts.map((row) => [row.userId, row._count?._all ?? 0])
  );
  const avgMap = new Map(
    sevenDayStats.map((row) => [row.userId, roundToOneDecimal(row._avg?.value)])
  );
  const sevenDayCountMap = new Map(
    sevenDayStats.map((row) => [row.userId, row._count?._all ?? 0])
  );

  const latestMap = new Map();
  for (const r of latestReadings) {
    if (!latestMap.has(r.userId)) {
      latestMap.set(r.userId, {
        date: formatDbDate(r.date),
        slot: r.slot,
        slotLabel: SLOT_LABELS[r.slot],
        value: r.value,
      });
    }
  }

  return assignments.map(({ patient, createdAt }) => ({
    id: patient.id,
    name: patient.name,
    email: patient.email,
    assignedAt: createdAt,
    todayCount: todayCountMap.get(patient.id) || 0,
    sevenDayAverage: avgMap.get(patient.id) ?? null,
    sevenDayCount: sevenDayCountMap.get(patient.id) || 0,
    latestReading: latestMap.get(patient.id) || null,
  }));
};

export const assignPatientByEmail = async (doctorId, patientEmail) => {
  const patient = await prisma.user.findUnique({
    where: { email: patientEmail },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!patient) {
    throw new AppError(404, 'No patient account found with that email.');
  }

  if (patient.role !== 'PATIENT') {
    throw new AppError(400, 'Only patient accounts can be assigned to a doctor.');
  }

  try {
    const assignment = await prisma.doctorPatient.create({
      data: {
        doctorId,
        patientId: patient.id,
      },
      select: {
        createdAt: true,
      },
    });

    return {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      assignedAt: assignment.createdAt,
    };
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, 'This patient is already assigned to you.');
    }
    throw error;
  }
};

export const unassignPatient = async (doctorId, patientId) => {
  const result = await prisma.doctorPatient.deleteMany({
    where: {
      doctorId,
      patientId,
    },
  });

  if (result.count === 0) {
    throw new AppError(404, 'Patient assignment not found.');
  }
};
