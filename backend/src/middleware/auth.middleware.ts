import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type UserRole = "user" | "admin";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const isUserRole = (role: unknown): role is UserRole =>
  role === "user" || role === "admin";

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res
      .status(500)
      .json({ message: "Authentication service is not configured" });
    return;
  }

  const authorization = req.header("Authorization");
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    res.status(401).json({ message: "Authentication required" });
    return;
  }

  try {
    const payload = jwt.verify(match[1], secret);
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      !isUserRole(payload.role)
    ) {
      res.status(401).json({ message: "Invalid or expired token" });
      return;
    }

    req.user = {
      id: payload.sub,
      role: payload.role,
    };
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const requireRole =
  (...allowedRoles: UserRole[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ message: "Insufficient permissions" });
      return;
    }

    next();
  };
