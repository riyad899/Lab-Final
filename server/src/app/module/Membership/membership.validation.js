import { z } from 'zod';

export const buyMembershipSchema = z.object({
  body: z
    .object({
      planId: z.string().trim().min(1, 'Plan ID cannot be empty').optional(),
      plan: z.string().trim().min(1, 'Plan ID cannot be empty').optional(),
    })
    .refine((data) => Boolean(data.planId || data.plan), {
      message: 'planId is required',
      path: ['planId'],
    }),
});
