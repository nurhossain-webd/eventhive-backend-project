import { pool } from "../../config/db";
import type { PoolClient } from "pg";
import type { ICreateEventPayload, IUpdateEventPayload } from "./event.interface";

export const createEvent = async (
  payload: ICreateEventPayload,
  organizerId: number
) => {
  const query = `
    INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at;
  `;

  const values = [
    payload.title,
    payload.description,
    payload.category,
    payload.date,
    payload.location,
    payload.total_seats,
    payload.price,
    organizerId,
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
};

export const findAllEvents = async (search?: string) => {
  const query = `
    SELECT id, title, description, category, date, location,
      total_seats, available_seats, price, organizer_id, created_at, updated_at
    FROM events
    ${search !== undefined ? "WHERE title ILIKE $1 OR description ILIKE $1" : ""}
    ORDER BY created_at DESC;
  `;

  const values = search !== undefined ? [`%${search}%`] : [];
  const result = await pool.query(query, values);
  return result.rows;
};

export const findEventById = async (id: number) => {
  const query = `
    SELECT e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      e.created_at, e.updated_at,
      json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
    FROM events AS e
    JOIN users AS u ON u.id = e.organizer_id
    WHERE e.id = $1;
  `;

  const result = await pool.query(query, [id]);
  return result.rows[0];
};

export const lockEventById = async (client: PoolClient, id: number) => {
  const result = await client.query(
    "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
    [id]
  );
  return result.rows[0] as { id: number; organizer_id: number } | undefined;
};

export const countConfirmedTickets = async (client: PoolClient, eventId: number) => {
  const result = await client.query(
    `SELECT COALESCE(SUM(tickets_booked), 0)::integer AS tickets_sold
     FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  return result.rows[0].tickets_sold as number;
};

const updatableColumns = [
  "title", "description", "category", "date", "location", "total_seats", "price",
] as const;

export const updateEvent = async (
  client: PoolClient,
  id: number,
  payload: IUpdateEventPayload,
  ticketsSold?: number
) => {
  const columns = updatableColumns.filter((column) => payload[column] !== undefined);
  const values: (string | number)[] = columns.map((column) => payload[column]!);
  const assignments = columns.map((column, index) => `${column} = $${index + 1}`);

  if (payload.total_seats !== undefined) {
    assignments.push(`available_seats = $${values.length + 1}`);
    values.push(payload.total_seats - ticketsSold!);
  }

  values.push(id);
  const result = await client.query(
    `UPDATE events SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length}
     RETURNING id, title, description, category, date, location,
       total_seats, available_seats, price, organizer_id, created_at, updated_at`,
    values
  );
  return result.rows[0];
};

export const deleteEvent = async (client: PoolClient, id: number) => {
  await client.query("DELETE FROM events WHERE id = $1", [id]);
};
