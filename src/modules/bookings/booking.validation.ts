import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z.number().int().positive().max(2147483647),
  tickets_booked: z.number().int().positive().max(2147483647),
}).strict();

export const bookingIdSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(
  z.number().int().positive().max(2147483647)
);
