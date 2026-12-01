import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validaterequest";
import { createBookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post("/", authenticate, validateRequest(createBookingSchema), createBookingController);

export { router as bookingRouter };
