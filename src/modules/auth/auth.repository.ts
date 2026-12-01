import { pool } from "../../config/db";
import { UserRole } from "./auth.interface";

export const findUserByEmail = async (email: string) => {
  const query = "SELECT * FROM users WHERE email = $1";
  const values = [email];

  const result = await pool.query(query, values);
  return result.rows[0];
};

export const createUser = async (name: string, email: string, password: string, role: UserRole) => {
  const query = `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at;
  `;
  const values = [name, email, password, role];

  const result = await pool.query(query, values);
  return result.rows[0];
};