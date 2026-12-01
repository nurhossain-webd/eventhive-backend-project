import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { createEvent } from "./event.service";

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
