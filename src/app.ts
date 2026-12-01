import express from "express";
import cors from "cors";
import { globalErrorHandler } from "./middleware/error.middleware";
import { authRouter } from "./modules/auth/auth.route";
import { eventRouter } from "./modules/events/event.route";
import { bookingRouter } from "./modules/bookings/booking.route";


const app = express();

app.use(express.json());
app.use(cors());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);


app.get("/", (req, res) => {
  res.send("WELCOME TO EVENTHIVE API");
});

app.use(globalErrorHandler);

export default app;
