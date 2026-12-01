import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { createBooking } from "./booking.service";

export const createBookingController = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");

  const booking = await createBooking(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};
