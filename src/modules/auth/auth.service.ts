import { ISignupPayload } from "./auth.interface";
import { findUserByEmail, createUser } from "./auth.repository";
import bcrypt from "bcrypt";
import { AppError } from "../../utils/AppError";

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