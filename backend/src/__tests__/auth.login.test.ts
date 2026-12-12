import bcrypt from "bcryptjs";
import jwt, { JwtPayload } from "jsonwebtoken";
import request from "supertest";
import app from "../app";
import { User } from "../models/user.model";

jest.mock("../models/user.model", () => ({
  User: {
    findOne: jest.fn(),
  },
}));

const LOGIN_URL = "/api/auth/login";
const JWT_SECRET = "test-only-jwt-secret-for-auth-login-tests";
const credentials = {
  email: "rahul@example.com",
  password: "Password@123",
};
const passwordHash = bcrypt.hashSync(credentials.password, 4);
const storedUser = {
  id: "user-123",
  name: "Rahul Sharma",
  email: credentials.email,
  password: passwordHash,
  role: "user",
};
const findUser = User.findOne as jest.Mock;

describe("POST /api/auth/login", () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeAll(() => {
    process.env.JWT_SECRET = JWT_SECRET;
  });

  beforeEach(() => {
    findUser.mockReset();
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it("authenticates a user and returns a signed token without the password hash", async () => {
    findUser.mockResolvedValue(storedUser);

    const res = await request(app).post(LOGIN_URL).send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({
      sub: storedUser.id,
    } as JwtPayload);
    expect(res.body.user).toEqual({
      id: storedUser.id,
      name: storedUser.name,
      email: storedUser.email,
      role: storedUser.role,
    });
    expect(JSON.stringify(res.body)).not.toContain(passwordHash);
    expect(findUser).toHaveBeenCalledWith({ email: credentials.email });
  });

  it("rejects an incorrect password with a generic unauthorized response", async () => {
    findUser.mockResolvedValue(storedUser);

    const res = await request(app)
      .post(LOGIN_URL)
      .send({ ...credentials, password: "WrongPassword@123" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  it("rejects an unknown email with the same generic unauthorized response", async () => {
    findUser.mockResolvedValue(null);

    const res = await request(app).post(LOGIN_URL).send(credentials);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid email or password");
  });

  it("returns a server error when the JWT signing secret is not configured", async () => {
    delete process.env.JWT_SECRET;
    findUser.mockResolvedValue(storedUser);

    try {
      const res = await request(app).post(LOGIN_URL).send(credentials);

      expect(res.status).toBe(500);
      expect(res.body.message).toBe("Authentication service is not configured");
      expect(findUser).not.toHaveBeenCalled();
    } finally {
      process.env.JWT_SECRET = JWT_SECRET;
    }
  });

  it.each([
    ["empty body", {}],
    ["missing email", { password: credentials.password }],
    ["missing password", { email: credentials.email }],
    ["malformed email", { ...credentials, email: "not-an-email" }],
    ["non-string password", { ...credentials, password: 12345 }],
  ])("returns a clear validation error for %s", async (_case, payload) => {
    const res = await request(app).post(LOGIN_URL).send(payload);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
    expect(findUser).not.toHaveBeenCalled();
  });
});
