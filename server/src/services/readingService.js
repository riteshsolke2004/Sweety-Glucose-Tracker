import prisma from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { invalidateUserReportCache } from '../utils/cache.js';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_LIMIT,
  MAX_READINGS_PER_DAY,
  SLOT_LABELS,
  SLOT_ORDER,
} from '../utils/constants.js';
import { formatDbDate, toDbDate } from '../utils/dateUtils.js';

const READING_SELECT = {
  id: true,
  date: true,
  slot: true,
  value: true,
  createdAt: true,
  updatedAt: true,
};

const formatReading = (reading) => ({
  id: reading.id,
  date: formatDbDate(reading.date),
  slot: reading.slot,
  slotLabel: SLOT_LABELS[reading.slot],
  value: reading.value,
  createdAt: reading.createdAt,
  updatedAt: reading.updatedAt,
});

const getDuplicateSlotMessage = (slot) =>
  `You already have an ${SLOT_LABELS[slot]} reading for this date.`;

const sortReadings = (readings) =>
  [...readings].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
  });

const ensureDailyLimitAndUniqueSlot = async (
  tx,
  { userId, dbDate, slot, excludeId = null, checkDailyLimit = true }
) => {
  const baseWhere = {
    userId,
    date: dbDate,
    ...(excludeId ? { id: { not: excludeId } } : {}),
  };

  if (checkDailyLimit) {
    const existingCount = await tx.reading.count({ where: baseWhere });
    if (existingCount >= MAX_READINGS_PER_DAY) {
      throw new AppError(
        409,
        `You can add only ${MAX_READINGS_PER_DAY} readings per day.`
      );
    }
  }

  const existingSlot = await tx.reading.findFirst({
    where: {
      ...baseWhere,
      slot,
    },
    select: { id: true },
  });

  if (existingSlot) {
    throw new AppError(409, getDuplicateSlotMessage(slot));
  }
};

export const createReading = async (userId, { date, slot, value }) => {
  const dbDate = toDbDate(date);

  try {
    const created = await prisma.$transaction(async (tx) => {
      await ensureDailyLimitAndUniqueSlot(tx, {
        userId,
        dbDate,
        slot,
        checkDailyLimit: true,
      });

      return tx.reading.create({
        data: {
          userId,
          date: dbDate,
          slot,
          value,
        },
        select: READING_SELECT,
      });
    });

    await invalidateUserReportCache(userId);
    return formatReading(created);
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, getDuplicateSlotMessage(slot));
    }
    throw error;
  }
};

export const getReadings = async (
  userId,
  { date, page = DEFAULT_PAGE, limit = DEFAULT_PAGE_LIMIT } = {}
) => {
  const where = {
    userId,
    ...(date ? { date: toDbDate(date) } : {}),
  };

  const skip = (page - 1) * limit;

  // Enum values in PostgreSQL sort by declaration order (MORNING_FASTING -> AFTER_DINNER),
  // so date DESC + slot ASC + id ASC produces stable, deterministic pagination in SQL.
  const [totalReadings, rows] = await Promise.all([
    prisma.reading.count({ where }),
    prisma.reading.findMany({
      where,
      select: READING_SELECT,
      orderBy: [{ date: 'desc' }, { slot: 'asc' }, { id: 'asc' }],
      skip,
      take: limit,
    }),
  ]);

  const totalPages = totalReadings === 0 ? 0 : Math.ceil(totalReadings / limit);

  return {
    readings: sortReadings(rows.map(formatReading)),
    currentPage: page,
    totalPages,
    totalReadings,
    hasNextPage: totalPages > 0 && page < totalPages,
    hasPreviousPage: page > 1 && totalReadings > 0,
  };
};

export const getReadingById = async (userId, readingId) => {
  const reading = await prisma.reading.findFirst({
    where: {
      id: readingId,
      userId,
    },
    select: READING_SELECT,
  });

  if (!reading) {
    throw new AppError(404, 'Reading not found.');
  }

  return formatReading(reading);
};

export const updateReading = async (
  userId,
  readingId,
  { date, slot, value }
) => {
  const dbDate = toDbDate(date);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.reading.findFirst({
        where: {
          id: readingId,
          userId,
        },
        select: {
          id: true,
          date: true,
          slot: true,
        },
      });

      if (!existing) {
        throw new AppError(404, 'Reading not found.');
      }

      const targetDateChanged = formatDbDate(existing.date) !== date;
      const targetSlotChanged = existing.slot !== slot;

      if (targetDateChanged || targetSlotChanged) {
        await ensureDailyLimitAndUniqueSlot(tx, {
          userId,
          dbDate,
          slot,
          excludeId: readingId,
          checkDailyLimit: targetDateChanged,
        });
      }

      return tx.reading.update({
        where: { id: readingId },
        data: {
          date: dbDate,
          slot,
          value,
        },
        select: READING_SELECT,
      });
    });

    await invalidateUserReportCache(userId);
    return formatReading(updated);
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, getDuplicateSlotMessage(slot));
    }
    throw error;
  }
};

export const deleteReading = async (userId, readingId) => {
  const deleted = await prisma.reading.deleteMany({
    where: {
      id: readingId,
      userId,
    },
  });

  if (deleted.count === 0) {
    throw new AppError(404, 'Reading not found.');
  }

  await invalidateUserReportCache(userId);
};
