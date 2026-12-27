import { z } from 'zod';
import { getTodayDateString } from '../utils/dateUtils.js';
import { readingDateSchema } from './readingValidator.js';

export const TREND_TYPES = ['daily', 'month-to-date', 'monthly'];

export const reportQuerySchema = z.object({
  date: readingDateSchema
    .optional()
    .transform((value) => value ?? getTodayDateString()),
});

export const trendsQuerySchema = z.object({
  type: z
    .enum(TREND_TYPES, {
      error: `Invalid trend type. Allowed values: ${TREND_TYPES.join(', ')}.`,
    })
    .optional()
    .transform((value) => value ?? 'daily'),
  date: readingDateSchema
    .optional()
    .transform((value) => value ?? getTodayDateString()),
});
