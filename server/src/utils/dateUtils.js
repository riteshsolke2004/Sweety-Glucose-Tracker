import { env } from '../config/env.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is strictly in YYYY-MM-DD format and represents
 * a real calendar date (e.g. rejects 2026-02-30 and 2025-02-29).
 */
export const isValidCalendarDate = (dateStr) => {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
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
