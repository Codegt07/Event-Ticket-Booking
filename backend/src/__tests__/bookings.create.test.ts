import path from "path";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { Booking } from "../models/booking.model";
import { Event, IEvent } from "../models/event.model";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;
const JWT_SECRET = "test-only-jwt-secret-for-booking-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const USER_ID = new mongoose.Types.ObjectId().toString();
const EVENTS_URL = "/api/events";
const eventDetails: IEvent = {
  eventCode: "EVT-2030-301",
  name: "Booking Event",
  venue: "Main Hall",
  category: "concert",
  startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  ticketPrice: 42.5,
  availableSeats: 10,
};

const eventsCollection = () => mongoose.connection.collection("events");
const bookingsCollection = () => mongoose.connection.collection("bookings");
const userToken = jwt.sign({ role: "user" }, JWT_SECRET, {
  subject: USER_ID,
  expiresIn: "1h",
});
const adminToken = jwt.sign({ role: "admin" }, JWT_SECRET, {
  subject: new mongoose.Types.ObjectId().toString(),
  expiresIn: "1h",
});
const createEvent = (overrides: Partial<IEvent> = {}) =>
  Event.create({ ...eventDetails, ...overrides });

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
  await Promise.all([Event.init(), Booking.init()]);
});

beforeEach(async () => {
  await bookingsCollection().deleteMany({});
  await eventsCollection().deleteMany({});
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await bookingsCollection().deleteMany({});
    await eventsCollection().deleteMany({});
    await mongoose.connection.close();
  }

  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

describe("POST /api/events/:id/book", () => {
  it("requires authentication", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .send({ tickets: 2 });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
  });

  it("creates a booking with a price snapshot and decrements event seats", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Booking confirmed");
    expect(res.body.booking).toMatchObject({
      userId: USER_ID,
      eventId: event.id,
      tickets: 3,
      totalPrice: 127.5,
      status: "confirmed",
    });
    expect(res.body.booking.id).toBeDefined();
    expect(res.body.booking.bookedAt).toBeDefined();
    expect((await Event.findById(event.id))?.availableSeats).toBe(7);

    const booking = await Booking.findById(res.body.booking.id);
    expect(booking?.user.toString()).toBe(USER_ID);
    expect(booking?.event.toString()).toBe(event.id);
  });

  it("rejects organizer accounts without changing event availability", async () => {
    const event = await createEvent();
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it.each([
    ["zero", 0],
    ["negative", -1],
    ["fractional", 1.5],
    ["numeric string", "2"],
    ["missing", undefined],
  ])("rejects %s ticket counts without changing seats or bookings", async (_case, tickets) => {
    const event = await createEvent();
    const payload = tickets === undefined ? {} : { tickets };
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Tickets must be a positive whole number");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("rejects a request exceeding available seats without changing state", async () => {
    const event = await createEvent({ availableSeats: 2 });
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Not enough seats available");
    expect((await Event.findById(event.id))?.availableSeats).toBe(2);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("rejects past events without changing seats or creating a booking", async () => {
    const event = await createEvent({
      startsAt: new Date(Date.now() - 60 * 1000),
    });
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Event has already started");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("rejects an event whose last seat has already been booked", async () => {
    const event = await createEvent({ availableSeats: 0 });
    const res = await request(app)
      .post(`${EVENTS_URL}/${event.id}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Not enough seats available");
    expect((await Event.findById(event.id))?.availableSeats).toBe(0);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("returns not found for an unknown event ID", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .post(`${EVENTS_URL}/${missingId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Event not found");
  });

  it("rejects a malformed event ID", async () => {
    const res = await request(app)
      .post(`${EVENTS_URL}/not-an-id/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event ID");
  });

  it("does not oversell when concurrent booking requests race", async () => {
    const event = await createEvent({ availableSeats: 3 });

    const responses = await Promise.all([
      request(app)
        .post(`${EVENTS_URL}/${event.id}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`${EVENTS_URL}/${event.id}/book`)
        .set("Authorization", `Bearer ${userToken}`)
        .send({ tickets: 2 }),
    ]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 400]);
    expect((await Event.findById(event.id))?.availableSeats).toBe(1);
    expect(await Booking.countDocuments()).toBe(1);
  });
});
