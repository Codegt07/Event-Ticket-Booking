import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { IUserDocument, User } from "../models/user.model";

export interface RegisterInput {
  name: unknown;
  email: unknown;
  password: unknown;
  role?: unknown;
}

export type RegisterResult =
  | {
      status: 201;
      message: string;
      token: string;
      user: {
        id: string;
        name: string;
        email: string;
        role: IUserDocument["role"];
      };
    }
  | {
      status: 409 | 500;
      message: string;
    };

export interface LoginInput {
  email: unknown;
  password: unknown;
}

export type LoginResult =
  | {
      status: 200;
      message: string;
      token: string;
      user: {
        id: string;
        name: string;
        email: string;
        role: IUserDocument["role"];
      };
    }
  | {
      status: 400 | 401 | 500;
      message: string;
    };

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

  const role = input.role === undefined ? "user" : input.role;
  if (role !== "user" && role !== "admin") {
    throw new Error("Role must be user or admin");
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return {
      status: 409,
      message: "Email is already registered",
    };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return {
      status: 500,
      message: "Authentication service is not configured",
    };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const createdUser = await User.create({
    name: input.name.trim(),
    email,
    password: passwordHash,
    role,
  });
  const token = jwt.sign(
    { role: createdUser.role },
    secret,
    { subject: createdUser.id, expiresIn: "1h" }
  );

  return {
    status: 201,
    message: "User registered successfully",
    token,
    user: {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      role: createdUser.role,
    },
  };
};

export const loginUser = async (input: LoginInput): Promise<LoginResult> => {
  if (typeof input.email !== "string") {
    return { status: 400, message: "Email is required" };
  }

  const email = input.email.trim().toLowerCase();
  if (!emailPattern.test(email)) {
    return { status: 400, message: "Valid email is required" };
  }

  if (typeof input.password !== "string" || input.password.length === 0) {
    return { status: 400, message: "Password is required" };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return {
      status: 500,
      message: "Authentication service is not configured",
    };
  }

  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(input.password, user.password))) {
    return { status: 401, message: "Invalid email or password" };
  }

  const token = jwt.sign(
    { role: user.role },
    secret,
    { subject: user.id, expiresIn: "1h" }
  );

  return {
    status: 200,
    message: "Login successful",
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};
