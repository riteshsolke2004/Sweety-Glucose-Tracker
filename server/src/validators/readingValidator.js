import { z } from 'zod';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_LIMIT,
  GLUCOSE_MAX_VALUE,
  GLUCOSE_MIN_VALUE,
  MAX_PAGE_LIMIT,
  TIME_SLOTS,
} from '../utils/constants.js';
import { isFutureDate, isValidCalendarDate } from '../utils/dateUtils.js';

const glucoseValueSchema = z.any().superRefine((val, ctx) => {
  if (
    val === undefined ||
    val === null ||
    (typeof val === 'string' && val.trim() === '')
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Please enter a glucose value.',
    });
    return;
  }

  if (
    typeof val !== 'number' ||
    !Number.isFinite(val) ||
    !Number.isInteger(val) ||
    val < GLUCOSE_MIN_VALUE ||
    val > GLUCOSE_MAX_VALUE
  ) {
    ctx.addIssue({
      code: 'custom',
      message: `Enter a whole number between ${GLUCOSE_MIN_VALUE} and ${GLUCOSE_MAX_VALUE} mg/dl.`,
    });
  }
});

export const readingDateSchema = z
  .string({ error: 'Please select a valid date.' })
  .trim()
  .min(1, { error: 'Please select a date.' })
  .refine(isValidCalendarDate, {
    error: 'Please enter a valid calendar date in YYYY-MM-DD format.',
  })
  .refine((value) => !isFutureDate(value), {
    error: 'Date cannot be in the future.',
  });

const timeSlotSchema = z.enum(TIME_SLOTS, {
  error: `Invalid time slot. Allowed values: ${TIME_SLOTS.join(', ')}.`,
});

export const readingBodySchema = z.object({
  date: readingDateSchema,
  slot: timeSlotSchema,
  value: glucoseValueSchema,
});

export const readingIdParamSchema = z.object({
  id: z.uuid({ error: 'Invalid reading ID.' }),
});

const positiveIntegerParam = (label, { min = 1, max = null } = {}) =>
  z.preprocess(
    (value) => (value === undefined ? undefined : value),
    z
      .string({ error: `${label} must be a whole number.` })
      .trim()
      .regex(/^\d+$/, { error: `${label} must be a positive whole number.` })
      .transform((value) => Number.parseInt(value, 10))
      .refine((value) => value >= min, {
        error: `${label} must be at least ${min}.`,
      })
      .refine((value) => (max === null ? true : value <= max), {
        error: `${label} must be at most ${max}.`,
      })
      .optional()
  );

export const readingQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .refine(isValidCalendarDate, {
      error: 'Please enter a valid calendar date in YYYY-MM-DD format.',
    })
    .optional(),
  page: positiveIntegerParam('Page', { min: 1 }).transform(
    (value) => value ?? DEFAULT_PAGE
  ),
  limit: positiveIntegerParam('Limit', { min: 1, max: MAX_PAGE_LIMIT }).transform(
    (value) => value ?? DEFAULT_PAGE_LIMIT
  ),
});
