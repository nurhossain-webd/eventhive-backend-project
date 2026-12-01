import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import type { UserRole } from "../modules/auth/auth.interface";
import { AppError } from "../utils/AppError";

const isUserRole = (role: unknown): role is UserRole =>
  role === "attendee" || role === "organizer";

export const authenticate: RequestHandler = (req, _res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next(new AppError(401, "Authentication required"));
  }

  const match = /^(?:Bearer )?([^\s]+)$/i.exec(authorization);
  if (!match) {
    return next(new AppError(401, "Invalid authorization token"));
  }

  try {
    const decoded = jwt.verify(match[1]!, env.jwtSecret!);

    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number" ||
      !Number.isInteger(decoded.id) ||
      decoded.id <= 0 ||
      !isUserRole(decoded.role)
    ) {
      return next(new AppError(401, "Invalid authorization token"));
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired authorization token"));
  }
};

export const authorize = (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "Forbidden"));
    }

    next();
  };
