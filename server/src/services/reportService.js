import prisma from '../config/prisma.js';
import { SLOT_LABELS, SLOT_ORDER } from '../utils/constants.js';
import {
  formatDbDate,
  getDailyDateRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  toDbDate,
} from '../utils/dateUtils.js';

const REPORT_READING_SELECT = {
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

const roundToOneDecimal = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 10) / 10;
};

const sortByDateDescAndSlot = (readings) =>
  [...readings].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) {
      return dateCompare;
    }
    return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
  });

const sortBySlotOrder = (readings) =>
  [...readings].sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);

const buildReportForRange = async (
  userId,
  { startDate, endDate },
  { sortDailyBySlot = false } = {}
) => {
  const where = {
    userId,
    date: {
      gte: toDbDate(startDate),
      lte: toDbDate(endDate),
    },
  };

  const [stats, rows] = await Promise.all([
    prisma.reading.aggregate({
      where,
      _max: { value: true },
      _min: { value: true },
      _avg: { value: true },
      _count: { _all: true },
    }),
    prisma.reading.findMany({
      where,
      select: REPORT_READING_SELECT,
      orderBy: [{ date: 'desc' }, { createdAt: 'asc' }],
    }),
  ]);

  const count = Number.isInteger(stats?._count?._all) ? stats._count._all : 0;

  if (count === 0) {
    return {
      startDate,
      endDate,
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      readings: [],
    };
  }

  const formattedReadings = rows.map(formatReading);
  const readings = sortDailyBySlot
    ? sortBySlotOrder(formattedReadings)
    : sortByDateDescAndSlot(formattedReadings);

  return {
    startDate,
    endDate,
    highest: stats._max?.value ?? null,
    lowest: stats._min?.value ?? null,
    average: roundToOneDecimal(stats._avg?.value),
    count,
    readings,
  };
};

export const generateDailyReport = async (userId, dateStr) => {
  const range = getDailyDateRange(dateStr);
  return buildReportForRange(userId, range, { sortDailyBySlot: true });
};

export const generateMonthToDateReport = async (userId, dateStr) => {
  const range = getMonthToDateRange(dateStr);
  return buildReportForRange(userId, range);
};

export const generateMonthlyReport = async (userId, dateStr) => {
  const range = getPreviousMonthRange(dateStr);
  return buildReportForRange(userId, range);
};
