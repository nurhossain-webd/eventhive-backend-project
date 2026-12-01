import type { PoolClient } from "pg";

export const lockEventForBooking = async (client: PoolClient, eventId: number) => {
  const result = await client.query(
    `SELECT id, organizer_id, date, available_seats
     FROM events WHERE id = $1 FOR UPDATE`,
    [eventId]
  );

  return result.rows[0] as {
    id: number;
    organizer_id: number;
    date: Date;
    available_seats: number;
  } | undefined;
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
    `SELECT (price * $2::integer)::numeric(12, 2)::text AS total_price
     FROM events WHERE id = $1`,
    [eventId, ticketsBooked]
  );
  return result.rows[0].total_price as string;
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
