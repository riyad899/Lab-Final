import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  body: z.object({
    isBlocked: z.boolean().optional(),
    role: z.enum(['user', 'admin']).optional(),
  }),
});
