import { env } from '../config/env.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses a validated YYYY-MM-DD string into integer { year, month, day } parts
 * without creating local-timezone Date objects.
 */
export const parseDateParts = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
};

/**
 * Formats integer { year, month, day } parts into YYYY-MM-DD.
 */
export const formatDateParts = (year, month, day) =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/**
 * Returns true if the given Gregorian year is a leap year.
 */
export const isLeapYear = (year) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/**
 * Returns the number of calendar days in a 1-indexed month (1 = Jan, 12 = Dec).
 */
export const getDaysInMonth = (year, month) => {
  const daysByMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return daysByMonth[month - 1];
};

/**
 * Validates that a string is strictly in YYYY-MM-DD format and represents
 * a real calendar date (e.g. rejects 2026-02-30 and 2025-02-29).
 */
export const isValidCalendarDate = (dateStr) => {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr)) {
    return false;
  }

  const { year, month, day } = parseDateParts(dateStr);
  if (month < 1 || month > 12) {
    return false;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
};

/**
 * Returns today's calendar date (YYYY-MM-DD) in the configured application timezone.
 */
export const getTodayDateString = (timeZone = env.appTimezone) => {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return formatter.format(new Date());
};

/**
 * Returns true if the YYYY-MM-DD string is strictly after today in the app timezone.
 */
export const isFutureDate = (dateStr, timeZone = env.appTimezone) =>
  dateStr > getTodayDateString(timeZone);

/**
 * Converts a validated YYYY-MM-DD string to a UTC midnight Date object for Prisma @db.Date.
 */
export const toDbDate = (dateStr) => new Date(`${dateStr}T00:00:00.000Z`);

/**
 * Formats a Prisma @db.Date (Date object) or YYYY-MM-DD string back to YYYY-MM-DD.
 */
export const formatDbDate = (date) => {
  if (typeof date === 'string') {
    return date.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
};

/**
 * Returns inclusive date bounds for the daily report of the selected date.
 */
export const getDailyDateRange = (dateStr) => ({
  startDate: dateStr,
  endDate: dateStr,
});

/**
 * Returns inclusive date bounds from the 1st of the selected month through the selected date.
 */
export const getMonthToDateRange = (dateStr) => {
  const { year, month } = parseDateParts(dateStr);
  return {
    startDate: formatDateParts(year, month, 1),
    endDate: dateStr,
  };
};

/**
 * Returns inclusive date bounds for the entire previous calendar month relative to dateStr.
 * Handles January -> December year rollover and February leap/non-leap lengths.
 */
export const getPreviousMonthRange = (dateStr) => {
  const { year, month } = parseDateParts(dateStr);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDay = getDaysInMonth(prevYear, prevMonth);

  return {
    startDate: formatDateParts(prevYear, prevMonth, 1),
    endDate: formatDateParts(prevYear, prevMonth, lastDay),
  };
};

/**
 * Shifts a YYYY-MM-DD string by daysDelta using UTC calendar math (DST-safe).
 */
export const shiftDateString = (dateStr, daysDelta) => {
  const { year, month, day } = parseDateParts(dateStr);
  const shifted = new Date(Date.UTC(year, month - 1, day + daysDelta));
  return shifted.toISOString().slice(0, 10);
};

/**
 * Returns inclusive 7-day rolling bounds ending on dateStr (6 days prior through dateStr).
 */
export const getRollingSevenDayRange = (dateStr) => ({
  startDate: shiftDateString(dateStr, -6),
  endDate: dateStr,
});

/**
 * Returns an ordered array of every YYYY-MM-DD date from startDate through endDate inclusive.
 */
export const listDatesInRange = (startDate, endDate) => {
  const dates = [];
  let current = startDate;
  while (current <= endDate) {
    dates.push(current);
    current = shiftDateString(current, 1);
  }
  return dates;
};
