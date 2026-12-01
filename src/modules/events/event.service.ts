import type { ICreateEventPayload, IUpdateEventPayload } from "./event.interface";
import { createEvent as createEventInRepository } from "./event.repository";
import {
  countConfirmedTickets,
  deleteEvent as deleteEventInRepository,
  findAllEvents,
  findEventById,
  lockEventById,
  updateEvent as updateEventInRepository,
} from "./event.repository";
import { AppError } from "../../utils/AppError";
import { pool } from "../../config/db";
import type { UserRole } from "../auth/auth.interface";

export const createEvent = async (
  payload: ICreateEventPayload,
  organizerId: number
) => createEventInRepository(payload, organizerId);

export const getAllEvents = (search?: string) => findAllEvents(search);

export const getEventById = async (id: number) => {
  const event = await findEventById(id);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  return event;
};

export const updateEvent = async (
  id: number,
  payload: IUpdateEventPayload,
  user: { id: number; role: UserRole }
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = await lockEventById(client, id);
    if (!event) throw new AppError(404, "Event not found");
    if (user.role !== "organizer" || event.organizer_id !== user.id) {
      throw new AppError(403, "Forbidden");
    }

    let ticketsSold: number | undefined;
    if (payload.total_seats !== undefined) {
      ticketsSold = await countConfirmedTickets(client, id);
      if (payload.total_seats < ticketsSold) {
        throw new AppError(400, "Total seats cannot be less than confirmed tickets sold");
      }
    }

    const updated = await updateEventInRepository(client, id, payload, ticketsSold);
    await client.query("COMMIT");
    return updated;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (
  id: number,
  user: { id: number; role: UserRole }
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const event = await lockEventById(client, id);
    if (!event) throw new AppError(404, "Event not found");
    if (user.role !== "organizer" || event.organizer_id !== user.id) {
      throw new AppError(403, "Forbidden");
    }

    if (await countConfirmedTickets(client, id)) {
      throw new AppError(400, "Cannot delete an event with confirmed bookings");
    }

    await deleteEventInRepository(client, id);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
