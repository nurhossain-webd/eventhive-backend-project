import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { cancelBooking, createBooking, getUserBookings } from "./booking.service";
import { bookingIdSchema } from "./booking.validation";

export const createBookingController = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");

  const booking = await createBooking(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

export const getUserBookingsController = async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, "Authentication required");

  const bookings = await getUserBookings(req.user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

export const cancelBookingController = async (req: Request, res: Response) => {
  const id = bookingIdSchema.safeParse(req.params.id);
  if (!id.success) throw new AppError(400, "Invalid booking ID");
  if (!req.user) throw new AppError(401, "Authentication required");

  const booking = await cancelBooking(id.data, req.user.id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};
