
import { Router } from "express";
import { signupController } from "./auth.controller";
import { signupSchema } from "./auth.validation";
import { validateRequest } from "../../middleware/validaterequest";

const router = Router();


router.post(
    "/signup",
    validateRequest(signupSchema),
    signupController
);

export { router as authRouter };