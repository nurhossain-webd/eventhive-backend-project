import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive(),
  tickets_booked: z.number().int().positive(),
}).strict();

export const bookingIdSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(
  z.number().int().positive().refine(Number.isSafeInteger)
);
