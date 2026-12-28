import prisma from '../config/prisma.js';
import {
  buildReportCacheKey,
  getCachedJson,
  setCachedJson,
} from '../utils/cache.js';
import { SLOT_LABELS, SLOT_ORDER } from '../utils/constants.js';
import {
  formatDbDate,
  getDailyDateRange,
  getMonthToDateRange,
  getPreviousMonthRange,
  getRollingSevenDayRange,
  listDatesInRange,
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
  const cacheKey = buildReportCacheKey(userId, 'daily', dateStr);
  const cached = await getCachedJson(cacheKey);
  if (cached) {
    return cached;
  }

  const range = getDailyDateRange(dateStr);
  const report = await buildReportForRange(userId, range, { sortDailyBySlot: true });
  await setCachedJson(cacheKey, report);
  return report;
};

export const generateMonthToDateReport = async (userId, dateStr) => {
  const cacheKey = buildReportCacheKey(userId, 'month-to-date', dateStr);
  const cached = await getCachedJson(cacheKey);
  if (cached) {
    return cached;
  }

  const range = getMonthToDateRange(dateStr);
  const report = await buildReportForRange(userId, range);
  await setCachedJson(cacheKey, report);
  return report;
};

export const generateMonthlyReport = async (userId, dateStr) => {
  const cacheKey = buildReportCacheKey(userId, 'monthly', dateStr);
  const cached = await getCachedJson(cacheKey);
  if (cached) {
    return cached;
  }

  const range = getPreviousMonthRange(dateStr);
  const report = await buildReportForRange(userId, range);
  await setCachedJson(cacheKey, report);
  return report;
};

const getTrendRange = (type, dateStr) => {
  switch (type) {
    case 'month-to-date':
      return getMonthToDateRange(dateStr);
    case 'monthly':
      return getPreviousMonthRange(dateStr);
    case 'daily':
    default:
      return getRollingSevenDayRange(dateStr);
  }
};

export const generateGlucoseTrends = async (userId, { type, date }) => {
  const cacheKey = buildReportCacheKey(userId, 'trends', type, date);
  const cached = await getCachedJson(cacheKey);
  if (cached) {
    return cached;
  }

  const { startDate, endDate } = getTrendRange(type, date);

  const grouped = await prisma.reading.groupBy({
    by: ['date'],
    where: {
      userId,
      date: {
        gte: toDbDate(startDate),
        lte: toDbDate(endDate),
      },
    },
    _avg: { value: true },
    _max: { value: true },
    _min: { value: true },
    _count: { _all: true },
    orderBy: { date: 'asc' },
  });

  const statsByDate = new Map();
  let totalReadings = 0;

  for (const row of grouped) {
    const key = formatDbDate(row.date);
    const count = Number.isInteger(row._count?._all) ? row._count._all : 0;
    totalReadings += count;

    statsByDate.set(key, {
      average: roundToOneDecimal(row._avg?.value),
      highest: row._max?.value ?? null,
      lowest: row._min?.value ?? null,
      count,
    });
  }

  // Emit every calendar day in range with null values for missing days
  // so charts render gaps instead of plotting zero.
  const points = listDatesInRange(startDate, endDate).map((pointDate) => {
    const dayStats = statsByDate.get(pointDate);
    if (!dayStats) {
      return {
        date: pointDate,
        average: null,
        highest: null,
        lowest: null,
        count: 0,
      };
    }
    return {
      date: pointDate,
      ...dayStats,
    };
  });

  const result = {
    type,
    startDate,
    endDate,
    totalReadings,
    hasData: totalReadings > 0,
    points,
  };

  await setCachedJson(cacheKey, result);
  return result;
};
