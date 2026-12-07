import { z } from 'zod';

export const createPlanSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Plan name is required'),
    duration_days: z
      .number({ message: 'Duration must be a number' })
      .int('Duration must be an integer')
      .min(7, 'Duration must be between 7 and 365 days')
      .max(365, 'Duration must be between 7 and 365 days'),
    price: z
      .number({ message: 'Price must be a number' })
      .gt(0, 'Price must be greater than 0'),
  }),
});

export const updatePlanSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(1, 'Plan name cannot be empty').optional(),
      duration_days: z
        .number({ message: 'Duration must be a number' })
        .int('Duration must be an integer')
        .min(7, 'Duration must be between 7 and 365 days')
        .max(365, 'Duration must be between 7 and 365 days')
        .optional(),
      price: z
        .number({ message: 'Price must be a number' })
        .gt(0, 'Price must be greater than 0')
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided',
    }),
});
