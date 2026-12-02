import type { PoolClient } from "pg";
import { pool } from "../../config/db";

export const lockEventForBooking = async (client: PoolClient, eventId: number) => {
  const result = await client.query(
    `SELECT id, organizer_id, date, total_seats, available_seats
     FROM events WHERE id = $1 FOR UPDATE`,
    [eventId]
  );

  return result.rows[0] as {
    id: number;
    organizer_id: number;
    date: Date;
    total_seats: number;
    available_seats: number;
  } | undefined;
};

export const findBookingsByAttendee = async (attendeeId: number) => {
  const result = await pool.query(
    `SELECT b.id,
       json_build_object('id', e.id, 'title', e.title,
         'date', e.date, 'location', e.location) AS event,
       b.tickets_booked, b.total_price, b.status, b.created_at
     FROM bookings AS b
     JOIN events AS e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId]
  );
  return result.rows;
};

export const findBookingEventId = async (client: PoolClient, bookingId: number) => {
  const result = await client.query(
    "SELECT event_id FROM bookings WHERE id = $1",
    [bookingId]
  );
  return result.rows[0]?.event_id as number | undefined;
};

export const lockBookingById = async (client: PoolClient, bookingId: number) => {
  const result = await client.query(
    `SELECT id, event_id, attendee_id, tickets_booked, status
     FROM bookings WHERE id = $1 FOR UPDATE`,
    [bookingId]
  );
  return result.rows[0] as {
    id: number;
    event_id: number;
    attendee_id: number;
    tickets_booked: number;
    status: "confirmed" | "cancelled";
  } | undefined;
};

export const restoreAvailableSeats = async (
  client: PoolClient,
  eventId: number,
  ticketsBooked: number
) => {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [ticketsBooked, eventId]
  );
};

export const cancelBooking = async (client: PoolClient, bookingId: number) => {
  const result = await client.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING id, event_id, attendee_id, tickets_booked,
       total_price, status, created_at, updated_at`,
    [bookingId]
  );
  return result.rows[0];
};

export const decreaseAvailableSeats = async (
  client: PoolClient,
  eventId: number,
  ticketsBooked: number
) => {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2`,
    [ticketsBooked, eventId]
  );
};

export const calculateTotalPrice = async (
  client: PoolClient,
  eventId: number,
  ticketsBooked: number
) => {
  const result = await client.query(
    `SELECT (price * $2::integer)::text AS total_price,
       (price * $2::integer <= 9999999999.99::numeric) AS fits_price_column
     FROM events WHERE id = $1`,
    [eventId, ticketsBooked]
  );
  return result.rows[0] as {
    total_price: string;
    fits_price_column: boolean;
  };
};

export const insertBooking = async (
  client: PoolClient,
  eventId: number,
  attendeeId: number,
  ticketsBooked: number,
  totalPrice: string
) => {
  const result = await client.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4::numeric, 'confirmed')
     RETURNING id, event_id, attendee_id, tickets_booked,
       total_price, status, created_at, updated_at`,
    [eventId, attendeeId, ticketsBooked, totalPrice]
  );

  return result.rows[0];
};
