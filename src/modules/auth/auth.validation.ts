import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),

  email: z.email("Invalid email address").max(255),

  password: z.string().min(1, "Password is required"),

  role: z.enum(["attendee", "organizer"]).optional(),
});

export const loginSchema = z.object({
  email: z.email("Invalid email address").max(255),

  password: z.string().min(1, "Password is required"),
});
