

import { Request, Response } from "express";
import { login, signup } from "./auth.service";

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

export const loginController = async (
  req: Request,
  res: Response
) => {
  const result = await login(req.body);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};