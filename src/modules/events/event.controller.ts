import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.service";
import { eventIdSchema, eventSearchSchema } from "./event.validation";

export const createEventController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError(401, "Authentication required");
  }

  const event = await createEvent(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

export const getAllEventsController = async (req: Request, res: Response) => {
  const search = eventSearchSchema.safeParse(req.query.search);
  if (!search.success) {
    throw new AppError(400, "Invalid search query");
  }

  const events = await getAllEvents(search.data);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

export const getEventByIdController = async (req: Request, res: Response) => {
  const id = eventIdSchema.safeParse(req.params.id);
  if (!id.success) {
    throw new AppError(400, "Invalid event ID");
  }

  const event = await getEventById(id.data);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

export const updateEventController = async (req: Request, res: Response) => {
  const id = eventIdSchema.safeParse(req.params.id);
  if (!id.success) throw new AppError(400, "Invalid event ID");
  if (!req.user) throw new AppError(401, "Authentication required");

  const event = await updateEvent(id.data, req.body, req.user);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

export const deleteEventController = async (req: Request, res: Response) => {
  const id = eventIdSchema.safeParse(req.params.id);
  if (!id.success) throw new AppError(400, "Invalid event ID");
  if (!req.user) throw new AppError(401, "Authentication required");

  await deleteEvent(id.data, req.user);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};
