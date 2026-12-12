import path from "path";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { Event, IEvent } from "../models/event.model";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;
const JWT_SECRET = "test-only-jwt-secret-for-add-seats-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const EVENTS_URL = "/api/events";
const eventDetails: IEvent = {
  ownerId: "admin-789",
  eventCode: "EVT-2030-201",
  name: "Seats Event",
  venue: "Main Hall",
  category: "concert",
  startsAt: new Date("2030-09-20T19:00:00.000Z"),
  ticketPrice: 80,
  availableSeats: 150,
};

const eventsCollection = () => mongoose.connection.collection("events");
const tokenFor = (role: "user" | "admin") =>
  jwt.sign({ role }, JWT_SECRET, { subject: `${role}-789`, expiresIn: "1h" });
const createEvent = () => Event.create(eventDetails);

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

describe("POST /api/events/:id/add-seats", () => {
  it("requires authentication", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/add-seats`)
      .send({ seats: 50 });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
    expect((await Event.findById(event.id))?.availableSeats).toBe(150);
  });

  it("rejects requests from regular users", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${tokenFor("user")}`)
      .send({ seats: 50 });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
    expect((await Event.findById(event.id))?.availableSeats).toBe(150);
  });

  it("allows an admin to add seats and persists the new total", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Seats added successfully");
    expect(res.body.event.availableSeats).toBe(200);
    expect((await Event.findById(event.id))?.availableSeats).toBe(200);
  });

  it("prevents an admin from adding seats to another admin's event", async () => {
    const event = await createEvent();
    const otherAdminToken = jwt.sign(
      { role: "admin" },
      JWT_SECRET,
      { subject: "admin-other", expiresIn: "1h" }
    );
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${otherAdminToken}`)
      .send({ seats: 50 });

    expect(res.status).toBe(404);
    expect((await Event.findById(event.id))?.availableSeats).toBe(150);
  });

  it.each([
    ["zero", 0],
    ["negative", -5],
    ["fractional", 1.5],
    ["numeric string", "50"],
    ["missing", undefined],
  ])("rejects %s seat counts without changing availability", async (_case, seats) => {
    const event = await createEvent();
    const payload = seats === undefined ? {} : { seats };
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Seats must be a positive whole number");
    expect((await Event.findById(event.id))?.availableSeats).toBe(150);
  });

  it("returns not found for an unknown event ID", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .post(`${EVENTS_URL}/${missingId}/add-seats`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ seats: 10 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Event not found");
  });

  it("rejects a malformed event ID", async () => {
    const res = await request(app)
      .post(`${EVENTS_URL}/not-an-id/add-seats`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ seats: 10 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event ID");
  });

  it("does not lose updates when admins add seats concurrently", async () => {
    const event = await createEvent();
    const token = tokenFor("admin");

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`${EVENTS_URL}/${event.id}/add-seats`)
          .set("Authorization", `Bearer ${token}`)
          .send({ seats: 10 })
      )
    );

    expect(responses.every((res) => res.status === 200)).toBe(true);
    expect((await Event.findById(event.id))?.availableSeats).toBe(200);
  });
});
