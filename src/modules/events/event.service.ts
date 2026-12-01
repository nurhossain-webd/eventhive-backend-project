import type { ICreateEventPayload } from "./event.interface";
import { createEvent as createEventInRepository } from "./event.repository";
import { findAllEvents, findEventById } from "./event.repository";
import { AppError } from "../../utils/AppError";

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
