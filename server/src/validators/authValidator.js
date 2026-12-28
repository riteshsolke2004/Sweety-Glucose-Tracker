import { z } from 'zod';
import { BCRYPT_MAX_PASSWORD_BYTES, USER_ROLES } from '../utils/constants.js';

const withinBcryptByteLimit = (value) =>
  Buffer.byteLength(value, 'utf8') <= BCRYPT_MAX_PASSWORD_BYTES;

const normalizedEmailSchema = z
  .string({ error: 'Email is required.' })
  .trim()
  .min(1, { error: 'Email is required.' })
  .max(255, { error: 'Email must be at most 255 characters.' })
  .pipe(z.email({ error: 'Please provide a valid email address.' }))
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required.' })
    .trim()
    .min(2, { error: 'Name must be at least 2 characters.' })
    .max(100, { error: 'Name must be at most 100 characters.' }),
  email: normalizedEmailSchema,
  password: z
    .string({ error: 'Password is required.' })
    .min(8, { error: 'Password must be at least 8 characters.' })
    .refine(withinBcryptByteLimit, {
      error: `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes.`,
    }),
  role: z
    .enum(USER_ROLES, {
      error: `Role must be one of: ${USER_ROLES.join(', ')}.`,
    })
    .optional()
    .transform((value) => value ?? 'PATIENT'),
});

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z
    .string({ error: 'Password is required.' })
    .min(1, { error: 'Password is required.' })
    .refine(withinBcryptByteLimit, {
      error: `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes.`,
    }),
});
