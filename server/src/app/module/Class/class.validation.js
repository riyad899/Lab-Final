import { z } from 'zod';

const futureDateSchema = z
  .union([z.string().trim().min(1, 'Start time is required'), z.date()])
  .transform((val, ctx) => {
    const parsed = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: 'custom', message: 'Invalid start_at date format' });
      return z.NEVER;
    }
    return parsed;
  })
  .refine((date) => date.getTime() > Date.now(), {
    message: 'Class start time must be in the future',
  });

export const createClassSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Class title is required'),
    trainer: z.string().trim().min(1, 'Trainer name is required'),
    start_at: futureDateSchema,
    capacity: z
      .number({ message: 'Capacity must be a number' })
      .int('Capacity must be an integer')
      .min(1, 'Capacity must be between 1 and 5')
      .max(5, 'Capacity must be between 1 and 5'),
  }),
});

export const updateClassSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(1, 'Class title cannot be empty').optional(),
      trainer: z.string().trim().min(1, 'Trainer name cannot be empty').optional(),
      start_at: futureDateSchema.optional(),
      capacity: z
        .number({ message: 'Capacity must be a number' })
        .int('Capacity must be an integer')
        .min(1, 'Capacity must be between 1 and 5')
        .max(5, 'Capacity must be between 1 and 5')
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided',
    }),
});
