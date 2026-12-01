import { pool } from "../../config/db";
import type { ICreateEventPayload } from "./event.interface";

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
