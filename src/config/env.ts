import { existsSync } from "node:fs";
import type { SignOptions } from "jsonwebtoken";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const required = (name: "DATABASE_URL" | "JWT_SECRET"): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} environment variable is required`);
  return value;
};

export const env = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || "7d") as
    NonNullable<SignOptions["expiresIn"]>,
};

