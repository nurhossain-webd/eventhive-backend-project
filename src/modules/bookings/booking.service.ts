import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { ICreateBookingPayload } from "./booking.interface";
import {
  calculateTotalPrice,
  cancelBooking as cancelBookingInRepository,
  decreaseAvailableSeats,
  findBookingEventId,
  findBookingsByAttendee,
  insertBooking,
  lockBookingById,
  lockEventForBooking,
  restoreAvailableSeats,
} from "./booking.repository";

export const createBooking = async (
  payload: ICreateBookingPayload,
  attendeeId: number
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await lockEventForBooking(client, payload.event_id);
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "You cannot book your own event");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Event date has passed");
    }
    if (event.available_seats < payload.tickets_booked) {
      throw new AppError(400, "Not enough seats available");
    }

    const price = await calculateTotalPrice(client, event.id, payload.tickets_booked);
    if (!price.fits_price_column) {
      throw new AppError(400, "Booking total exceeds the supported price range");
    }
    await decreaseAvailableSeats(client, event.id, payload.tickets_booked);
    const booking = await insertBooking(
      client,
      event.id,
      attendeeId,
      payload.tickets_booked,
      price.total_price
    );

    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getUserBookings = (attendeeId: number) =>
  findBookingsByAttendee(attendeeId);

export const cancelBooking = async (bookingId: number, attendeeId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Look up the event ID without locking the booking, then lock event first.
    const eventId = await findBookingEventId(client, bookingId);
    if (eventId === undefined) throw new AppError(404, "Booking not found");

    const event = await lockEventForBooking(client, eventId);
    if (!event) throw new AppError(404, "Booking not found");

    const booking = await lockBookingById(client, bookingId);
    if (!booking) throw new AppError(404, "Booking not found");
    if (booking.event_id !== eventId) throw new AppError(404, "Booking not found");
    if (booking.attendee_id !== attendeeId) {
      throw new AppError(403, "Forbidden");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking already cancelled");
    }
    if (event.date.getTime() <= Date.now()) {
      throw new AppError(400, "Event date has passed");
    }
    if (event.available_seats + booking.tickets_booked > event.total_seats) {
      throw new AppError(400, "Cannot restore seats beyond event capacity");
    }

    const cancelled = await cancelBookingInRepository(client, bookingId);
    await restoreAvailableSeats(client, eventId, booking.tickets_booked);
    await client.query("COMMIT");
    return cancelled;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
