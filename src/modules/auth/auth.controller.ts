

import { Request, Response } from "express";
import { signup } from "./auth.service";

export const signupController = async (
  req: Request,
  res: Response
) => {
    const newUser = await signup(req.body);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: newUser
  });
};