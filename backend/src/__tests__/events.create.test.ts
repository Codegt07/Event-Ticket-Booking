import path from "path";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { Event } from "../models/event.model";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;
const JWT_SECRET = "test-only-jwt-secret-for-event-creation-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const EVENTS_URL = "/api/events";
const validEvent = {
  eventCode: "EVT-2030-001",
  name: "Future Sounds",
  venue: "Riverside Park",
  category: "concert" as const,
  startsAt: "2030-07-14T18:00:00.000Z",
  ticketPrice: 75.5,
  availableSeats: 200,
};

const eventsCollection = () => mongoose.connection.collection("events");
const tokenFor = (role: "user" | "admin") =>
  jwt.sign({ role }, JWT_SECRET, { subject: `${role}-123`, expiresIn: "1h" });

beforeAll(async () => {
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

  process.env.JWT_SECRET = JWT_SECRET;
  await Event.init();
});

beforeEach(async () => {
  await eventsCollection().deleteMany({});
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await eventsCollection().deleteMany({});
    await mongoose.connection.close();
  }

  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe("POST /api/events", () => {
  it("requires authentication", async () => {
    const res = await request(app).post(EVENTS_URL).send(validEvent);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  describe("GET /api/events/mine", () => {
    it("returns only events owned by the authenticated admin", async () => {
      await Event.create({ ...validEvent, ownerId: "admin-123" });
      await Event.create({
        ...validEvent,
        eventCode: "EVT-2030-002",
        ownerId: "another-admin",
      });

      const res = await request(app)
        .get(`${EVENTS_URL}/mine`)
        .set("Authorization", `Bearer ${tokenFor("admin")}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe(validEvent.eventCode);
    });

    it("rejects a regular user", async () => {
      const res = await request(app)
        .get(`${EVENTS_URL}/mine`)
        .set("Authorization", `Bearer ${tokenFor("user")}`);

      expect(res.status).toBe(403);
    });
  });

  it("rejects a regular user", async () => {
    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("user")}`)
      .send(validEvent);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
  });

  it("allows an admin to create and persist an event", async () => {
    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send(validEvent);

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Event created successfully");
    expect(res.body.event).toMatchObject({
      eventCode: validEvent.eventCode,
      name: validEvent.name,
      venue: validEvent.venue,
      category: validEvent.category,
      ticketPrice: validEvent.ticketPrice,
      availableSeats: validEvent.availableSeats,
    });
    expect(res.body.event.id).toBeDefined();
    expect((await Event.findById(res.body.event.id))?.ownerId).toBe("admin-123");
    expect(await Event.countDocuments()).toBe(1);
  });

  it("stores and returns an optional valid image URL", async () => {
    const imageUrl = "https://cdn.example.test/events/future-sounds.jpg";
    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...validEvent, imageUrl });

    expect(res.status).toBe(201);
    expect(res.body.event.imageUrl).toBe(imageUrl);
    expect((await Event.findById(res.body.event.id))?.imageUrl).toBe(imageUrl);
  });

  it("rejects image URLs with unsupported protocols", async () => {
    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...validEvent, imageUrl: "javascript:alert(1)" });

    expect(res.status).toBe(400);
    expect(await Event.countDocuments()).toBe(0);
  });

  it("returns a clear validation error for invalid event details", async () => {
    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...validEvent, category: "festival" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event details");
    expect(await Event.countDocuments()).toBe(0);
  });

  it("rejects an event code that already exists", async () => {
    await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send(validEvent)
      .expect(201);

    const res = await request(app)
      .post(EVENTS_URL)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...validEvent, eventCode: validEvent.eventCode.toLowerCase() });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Event code already exists");
    expect(await Event.countDocuments()).toBe(1);
  });
});
