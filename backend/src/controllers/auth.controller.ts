import { Request, Response } from "express";
import { loginUser, registerUser } from "../services/auth.service";

export const register = async (req: Request, res: Response) => {
  try {
    const result = await registerUser({
      name: req.body?.name,
      email: req.body?.email,
      password: req.body?.password,
      role: req.body?.role,
    });

    if (result.status !== 201) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: result.message,
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";
    return res.status(400).json({ message });
  }
};

export const login = async (req: Request, res: Response) => {
  const result = await loginUser({
    email: req.body?.email,
    password: req.body?.password,
  });
  const { status, ...response } = result;

  return res.status(status).json(response);
};
