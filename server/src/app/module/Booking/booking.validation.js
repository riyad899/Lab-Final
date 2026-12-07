import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const bookClassSchema = z.object({
  body: z.object({
    classId: objectIdSchema,
  }),
});

export const bookClassParamSchema = z.object({
  params: z.object({
    classId: objectIdSchema,
  }),
});

export const cancelBookingSchema = z.object({
  params: z.object({
    bookingId: objectIdSchema,
  }),
});

export const getMyBookingsSchema = z.object({
  query: z.object({
    status: z.enum(['booked', 'cancelled']).optional(),
  }),
});
