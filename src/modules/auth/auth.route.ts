
import { Router } from "express";
import { loginController, signupController } from "./auth.controller";
import { loginSchema, signupSchema } from "./auth.validation";
import { validateRequest } from "../../middleware/validaterequest";

const router = Router();


router.post(
    "/signup",
    validateRequest(signupSchema),
    signupController
);

router.post(
    "/login",
    validateRequest(loginSchema),
    loginController
);

export { router as authRouter };