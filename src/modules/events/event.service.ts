import type { ICreateEventPayload } from "./event.interface";
import { createEvent as createEventInRepository } from "./event.repository";

export const createEvent = async (
  payload: ICreateEventPayload,
  organizerId: number
) => createEventInRepository(payload, organizerId);
