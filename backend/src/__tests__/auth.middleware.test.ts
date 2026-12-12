import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { authenticateToken, requireRole } from "../middleware/auth.middleware";

const JWT_SECRET = "test-only-jwt-secret-for-middleware-tests";
const app = express();

app.get("/protected", authenticateToken, (req, res) => {
  res.status(200).json({ user: req.user });
});
app.get("/admin", authenticateToken, requireRole("admin"), (_req, res) => {
  res.sendStatus(200);
});

const createToken = (role: "user" | "admin" = "user") =>
  jwt.sign({ role }, JWT_SECRET, { subject: "user-123", expiresIn: "1h" });

describe("JWT authorization middleware", () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it("rejects requests without a bearer token", async () => {
    const res = await request(app).get("/protected");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it.each([
    ["malformed", "not-a-jwt"],
    ["signed with another secret", jwt.sign({ role: "user" }, "wrong-secret")],
    [
      "expired",
      jwt.sign({ role: "user" }, JWT_SECRET, {
        subject: "user-123",
        expiresIn: -1,
      }),
    ],
    ["missing required claims", jwt.sign({ role: "user" }, JWT_SECRET)],
  ])("rejects a %s token", async (_case, token) => {
    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid or expired token");
  });

  it("allows a user with a valid bearer token", async () => {
    const res = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: "user-123", role: "user" });
  });

  it("rejects a non-admin user from an admin-only route", async () => {
    const res = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
  });

  it("allows an admin with a valid token on an admin-only route", async () => {
    const res = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${createToken("admin")}`);

    expect(res.status).toBe(200);
  });

  it("fails closed when the JWT secret is not configured", async () => {
    delete process.env.JWT_SECRET;

    try {
      const res = await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${createToken()}`);

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("Authentication service is not configured");
    } finally {
      process.env.JWT_SECRET = JWT_SECRET;
    }
  });
});
