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
const JWT_SECRET = "test-only-jwt-secret-for-my-bookings-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const USER_ID = new mongoose.Types.ObjectId().toString();
const OTHER_USER_ID = new mongoose.Types.ObjectId().toString();
const BOOKINGS_URL = "/api/bookings/me";
const eventDetails: IEvent = {
  eventCode: "EVT-2030-401",
  name: "My Booked Event",
  venue: "West Hall",
  imageUrl: "https://images.example.test/booked-event.jpg",
  category: "concert",
  startsAt: new Date("2030-10-10T19:00:00.000Z"),
  ticketPrice: 60,
  availableSeats: 20,
};
const tokenFor = (userId: string) =>
  jwt.sign({ role: "user" }, JWT_SECRET, { subject: userId, expiresIn: "1h" });

const eventsCollection = () => mongoose.connection.collection("events");
const bookingsCollection = () => mongoose.connection.collection("bookings");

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

describe("GET /api/bookings/me", () => {
  it("requires authentication", async () => {
    const res = await request(app).get(BOOKINGS_URL);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it("returns only the authenticated user's bookings with event details", async () => {
    const firstEvent = await Event.create(eventDetails);
    const secondEvent = await Event.create({
      ...eventDetails,
      eventCode: "EVT-2030-402",
      name: "Second Booked Event",
    });
    const otherEvent = await Event.create({
      ...eventDetails,
      eventCode: "EVT-2030-403",
      name: "Someone Else's Event",
    });

    await Booking.create([
      {
        user: USER_ID,
        event: firstEvent.id,
        tickets: 2,
        totalPrice: 120,
        bookedAt: new Date("2030-01-01T10:00:00.000Z"),
        status: "confirmed",
      },
      {
        user: USER_ID,
        event: secondEvent.id,
        tickets: 1,
        totalPrice: 60,
        bookedAt: new Date("2030-01-02T10:00:00.000Z"),
        status: "cancelled",
      },
      {
        user: OTHER_USER_ID,
        event: otherEvent.id,
        tickets: 3,
        totalPrice: 180,
        bookedAt: new Date("2030-01-03T10:00:00.000Z"),
        status: "confirmed",
      },
    ]);

    const res = await request(app)
      .get(BOOKINGS_URL)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(2);
    expect(res.body.bookings.map((booking: { eventId: string }) => booking.eventId))
      .toEqual([secondEvent.id, firstEvent.id]);
    expect(res.body.bookings[0]).toMatchObject({
      userId: USER_ID,
      tickets: 1,
      totalPrice: 60,
      status: "cancelled",
      event: {
        id: secondEvent.id,
        eventCode: "EVT-2030-402",
        name: "Second Booked Event",
      },
    });
    expect(res.body.bookings[1].event.imageUrl).toBe(
      "https://images.example.test/booked-event.jpg"
    );
    expect(res.body.bookings[0].bookedAt).toBeDefined();
    expect(res.body.bookings[0]).not.toHaveProperty("user");
    expect(res.body.bookings[0]).not.toHaveProperty("password");
  });

  it("returns an empty array when the user has no bookings", async () => {
    const res = await request(app)
      .get(BOOKINGS_URL)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });
});
