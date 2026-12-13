import path from "path";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";

// Load ONLY the test env file, never the development .env
dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;
const REGISTER_URL = "/api/auth/register";
const JWT_SECRET = "test-only-jwt-secret-for-auth-register-tests";
const originalJwtSecret = process.env.JWT_SECRET;

const validUser = {
  name: "Rahul Sharma",
  email: "rahul@example.com",
  password: "Password@123",
};

const usersCollection = () => mongoose.connection.collection("users");

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  if (!MONGO_URI) {
    throw new Error("MONGO_URI_TEST is not set in .env.test");
  }

  await mongoose.connect(MONGO_URI);

  const dbName = mongoose.connection.db?.databaseName ?? "";
  if (!dbName.toLowerCase().includes("test") || dbName === "test") {
    await mongoose.connection.close();
    throw new Error(
      `Refusing to run tests on database "${dbName}". Use a dedicated test database like "event_booking_test".`
    );
  }
});

beforeEach(async () => {
  await usersCollection().deleteMany({});
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await usersCollection().deleteMany({});
    await mongoose.connection.close();
  }
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe("POST /api/auth/register", () => {
  describe("success (201)", () => {
    it("should create a user and return 201 with user details", async () => {
      const res = await request(app).post(REGISTER_URL).send(validUser);

      expect(res.status).toBe(201);
      expect(res.headers["content-type"]).toMatch(/application\/json/);
      expect(res.body).toHaveProperty("message");
      expect(res.body.user).toBeDefined();
      expect(res.body.user.id ?? res.body.user._id).toBeDefined();
      expect(res.body.user.name).toBe(validUser.name);
      expect(res.body.user.email).toBe(validUser.email);
      expect(res.body.user.role).toBe("user");
      expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({
        sub: res.body.user.id ?? res.body.user._id,
        role: "user",
      });
    });

    it("should not expose the password in the response", async () => {
      const res = await request(app).post(REGISTER_URL).send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.user).not.toHaveProperty("password");
      expect(JSON.stringify(res.body)).not.toContain(validUser.password);
    });

    it("should store the password as a bcrypt hash in the database", async () => {
      await request(app).post(REGISTER_URL).send(validUser).expect(201);

      const saved = await usersCollection().findOne({ email: validUser.email });

      expect(saved).not.toBeNull();
      expect(typeof saved?.password).toBe("string");
      expect(saved?.password).not.toBe(validUser.password);
      expect(saved?.password).toMatch(/^\$2[aby]\$\d{2}\$.{53}$/);
    });

    it("should save the email in lowercase", async () => {
      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, email: "Rahul@Example.COM" });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("rahul@example.com");

      const saved = await usersCollection().findOne({ email: "rahul@example.com" });
      expect(saved).not.toBeNull();
      expect(await usersCollection().countDocuments({ email: "Rahul@Example.COM" })).toBe(0);
    });

    it("should accept a password of exactly 6 characters", async () => {
      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, password: "abc123" });

      expect(res.status).toBe(201);
    });

    it("should create an administrator account when the role is selected", async () => {
      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, role: "admin" });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("admin");
      expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({
        sub: res.body.user.id ?? res.body.user._id,
        role: "admin",
      });
      const saved = await usersCollection().findOne({ email: validUser.email });
      expect(saved?.role).toBe("admin");
    });

    it("should reject roles other than user or admin", async () => {
      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, role: "superadmin" });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Role must be user or admin");
      expect(await usersCollection().countDocuments()).toBe(0);
    });
  });

  describe("duplicate email (409)", () => {
    it("should reject an already registered email", async () => {
      await request(app).post(REGISTER_URL).send(validUser).expect(201);

      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, name: "Another User" });

      expect(res.status).toBe(409);
      expect(res.body).toHaveProperty("message");
      expect(await usersCollection().countDocuments()).toBe(1);
    });

    it("should not let an existing email register a second role", async () => {
      await request(app).post(REGISTER_URL).send(validUser).expect(201);

      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, role: "admin" });

      expect(res.status).toBe(409);
      expect(await usersCollection().countDocuments()).toBe(1);
      expect(
        (await usersCollection().findOne({ email: validUser.email }))?.role
      ).toBe("user");
    });

    it("should treat duplicate email check as case-insensitive", async () => {
      await request(app).post(REGISTER_URL).send(validUser).expect(201);

      const res = await request(app)
        .post(REGISTER_URL)
        .send({ ...validUser, email: "RAHUL@EXAMPLE.COM" });

      expect(res.status).toBe(409);
      expect(res.body).toHaveProperty("message");
      expect(await usersCollection().countDocuments()).toBe(1);
    });
  });

  describe("invalid or missing fields (400)", () => {
    const { name, email, password } = validUser;

    it.each<[string, Record<string, unknown>]>([
      ["body is empty", {}],
      ["name is missing", { email, password }],
      ["email is missing", { name, password }],
      ["password is missing", { name, email }],
      ["name is only whitespace", { name: "   ", email, password }],
      ["name is not a string", { name: 12345, email, password }],
      ["email format is invalid", { name, email: "not-an-email", password }],
      ["email is not a string", { name, email: 12345, password }],
      ["password is not a string", { name, email, password: 123456 }],
      ["password is shorter than 6 characters", { name, email, password: "abc12" }],
    ])("should return 400 when %s", async (_case, payload) => {
      const res = await request(app).post(REGISTER_URL).send(payload);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("message");
      expect(await usersCollection().countDocuments()).toBe(0);
    });
  });
});
