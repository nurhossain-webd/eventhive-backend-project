import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validaterequest";
import {
  cancelBookingController,
  createBookingController,
  getUserBookingsController,
} from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.get("/", authenticate, getUserBookingsController);
router.post("/", authenticate, validateRequest(createBookingSchema), createBookingController);
router.patch("/:id/cancel", authenticate, cancelBookingController);

export { router as bookingRouter };
