import { ILoginPayload, ISignupPayload } from "./auth.interface";
import { findUserByEmail, createUser } from "./auth.repository";
import bcrypt from "bcrypt";
import { AppError } from "../../utils/AppError";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export const signup = async (payload: ISignupPayload) => {
  const { name, email, password, role = "attendee" } = payload;

  // Check if the user already exists
  const existingUser = await findUserByEmail(email);
 if (existingUser) {
  throw new AppError(409, "Email already registered");
}

  const hashedPassword = await bcrypt.hash(password, 10); 

  // Create a new user
  const newUser = await createUser(name, email, hashedPassword, role);

  return newUser;
};

export const login = async (payload: ILoginPayload) => {
  const { email, password } = payload;

  // Find user
  const user = await findUserByEmail(email);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  // Verify password
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  // Generate JWT
  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    env.jwtSecret!,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );

  // Return token and user information
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};