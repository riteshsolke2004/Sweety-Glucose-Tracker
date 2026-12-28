import { z } from 'zod';

export const assignPatientSchema = z.object({
  patientEmail: z
    .string({ error: 'Patient email is required.' })
    .trim()
    .min(1, { error: 'Patient email is required.' })
    .max(255, { error: 'Email must be at most 255 characters.' })
    .pipe(z.email({ error: 'Please provide a valid patient email address.' }))
    .transform((value) => value.toLowerCase()),
});

export const patientIdParamSchema = z.object({
  patientId: z.uuid({ error: 'Invalid patient ID.' }),
});
