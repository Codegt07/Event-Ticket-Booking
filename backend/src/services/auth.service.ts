import bcrypt from "bcryptjs";
import { IUserDocument, User } from "../models/user.model";

export interface RegisterInput {
  name: unknown;
  email: unknown;
  password: unknown;
}

export interface RegisterResult {
  status: 201 | 409;
  message: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const registerUser = async (
  input: RegisterInput
): Promise<RegisterResult> => {
  if (typeof input.name !== "string" || input.name.trim().length === 0) {
    throw new Error("Name is required");
  }

  if (typeof input.email !== "string") {
    throw new Error("Email is required");
  }

  const email = input.email.trim().toLowerCase();
  if (!emailPattern.test(email)) {
    throw new Error("Valid email is required");
  }

  if (typeof input.password !== "string" || input.password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return {
      status: 409,
      message: "Email is already registered",
    };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const createdUser = await User.create({
    name: input.name.trim(),
    email,
    password: passwordHash,
  });

  return {
    status: 201,
    message: "User registered successfully",
    user: {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
    },
  };
};
