import { z } from "zod";

export const createEventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required").max(100),
  date: z.iso.datetime({ offset: true }),
  location: z.string().trim().min(1, "Location is required"),
  total_seats: z.number().int().positive(),
  price: z.number().finite().nonnegative().max(99999999.99).refine(
    (price) => /^\d+(?:\.\d{1,2})?$/.test(String(price)),
    "Price must have at most two decimal places"
  ),
});
