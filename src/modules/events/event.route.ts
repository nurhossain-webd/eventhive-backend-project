import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validaterequest";
import {
  createEventController,
  getAllEventsController,
  getEventByIdController,
  updateEventController,
  deleteEventController,
} from "./event.controller";
import { createEventSchema, updateEventSchema } from "./event.validation";

const router = Router();

router.get("/", getAllEventsController);
router.get("/:id", getEventByIdController);

router.post(
  "/",
  authenticate,
  authorize("organizer"),
  validateRequest(createEventSchema),
  createEventController
);

router.patch("/:id", authenticate, validateRequest(updateEventSchema), updateEventController);
router.delete("/:id", authenticate, deleteEventController);

export { router as eventRouter };
