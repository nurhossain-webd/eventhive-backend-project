import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validaterequest";
import {
  createEventController,
  getAllEventsController,
  getEventByIdController,
} from "./event.controller";
import { createEventSchema } from "./event.validation";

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

export { router as eventRouter };
