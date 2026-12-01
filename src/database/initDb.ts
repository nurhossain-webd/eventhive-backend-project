import { pool } from "../config/db";
import { createBookingsTable } from "./schema/bookings.schema";
import { createEventsTable } from "./schema/events.schema";
import {  createUsersTable } from "./schema/users.schema";

export const initDb = async () => {
    await pool.query("SELECT 1");

    await createUsersTable();
    await createEventsTable();
    await createBookingsTable();
   

    console.log("Database initialized successfully.");
 
};