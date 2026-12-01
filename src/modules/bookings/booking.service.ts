import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { ICreateBookingPayload } from "./booking.interface";
import {
  calculateTotalPrice,
  decreaseAvailableSeats,
  insertBooking,
  lockEventForBooking,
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

    const totalPrice = await calculateTotalPrice(client, event.id, payload.tickets_booked);
    await decreaseAvailableSeats(client, event.id, payload.tickets_booked);
    const booking = await insertBooking(
      client,
      event.id,
      attendeeId,
      payload.tickets_booked,
      totalPrice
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
