import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";

export const globalErrorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    err.status === 400 &&
    "body" in err
  ) {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: [{ field: "body", message: "Malformed JSON request body" }],
    });
  }

  // PostgreSQL duplicate email error
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    err.code === "23505" &&
    "constraint" in err &&
    err.constraint === "users_email_key"
  ) {
    return res.status(409).json({
      success: false,
      message: "Email already registered",
    });
  }

  // Unexpected errors
  console.error(err);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
