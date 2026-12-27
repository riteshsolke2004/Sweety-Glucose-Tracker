import { z } from 'zod';
import { getTodayDateString } from '../utils/dateUtils.js';
import { readingDateSchema } from './readingValidator.js';

export const reportQuerySchema = z.object({
  date: readingDateSchema
    .optional()
    .transform((value) => value ?? getTodayDateString()),
});
