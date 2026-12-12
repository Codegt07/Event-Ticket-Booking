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
const JWT_SECRET = "test-only-jwt-secret-for-booking-cancellation-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const USER_ID = new mongoose.Types.ObjectId().toString();
const OTHER_USER_ID = new mongoose.Types.ObjectId().toString();
const BOOKINGS_URL = "/api/bookings";
const eventDetails: IEvent = {
  eventCode: "EVT-2030-501",
  name: "Cancellation Event",
  venue: "Main Hall",
  category: "concert",
  startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  ticketPrice: 55,
  availableSeats: 8,
};

const eventsCollection = () => mongoose.connection.collection("events");
const bookingsCollection = () => mongoose.connection.collection("bookings");
const tokenFor = (userId: string) =>
  jwt.sign({ role: "user" }, JWT_SECRET, { subject: userId, expiresIn: "1h" });
const createBooking = async (
  options: { userId?: string; eventStartsAt?: Date; status?: "confirmed" | "cancelled" } = {}
) => {
  const event = await Event.create({
    ...eventDetails,
    startsAt: options.eventStartsAt ?? eventDetails.startsAt,
  });
  const booking = await Booking.create({
    user: options.userId ?? USER_ID,
    event: event.id,
    tickets: 2,
    totalPrice: 110,
    bookedAt: new Date(),
    status: options.status ?? "confirmed",
  });
  return { event, booking };
};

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

describe("POST /api/bookings/:id/cancel", () => {
  it("requires authentication", async () => {
    const { booking, event } = await createBooking();
    const res = await request(app).post(`${BOOKINGS_URL}/${booking.id}/cancel`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
    expect((await Booking.findById(booking.id))?.status).toBe("confirmed");
    expect((await Event.findById(event.id))?.availableSeats).toBe(8);
  });

  it("allows the booking owner to cancel before the event and restores seats", async () => {
    const { booking, event } = await createBooking();
    const res = await request(app)
      .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Booking cancelled");
    expect(res.body.booking.status).toBe("cancelled");
    expect((await Booking.findById(booking.id))?.status).toBe("cancelled");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
  });

  it("prevents another user from cancelling the booking", async () => {
    const { booking, event } = await createBooking();
    const res = await request(app)
      .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${tokenFor(OTHER_USER_ID)}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("You can only cancel your own bookings");
    expect((await Booking.findById(booking.id))?.status).toBe("confirmed");
    expect((await Event.findById(event.id))?.availableSeats).toBe(8);
  });

  it("rejects cancellation after the event starts", async () => {
    const { booking, event } = await createBooking({
      eventStartsAt: new Date(Date.now() - 60 * 1000),
    });
    const res = await request(app)
      .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Event has already started");
    expect((await Booking.findById(booking.id))?.status).toBe("confirmed");
    expect((await Event.findById(event.id))?.availableSeats).toBe(8);
  });

  it("rejects a second cancellation without restoring seats twice", async () => {
    const { booking, event } = await createBooking({ status: "cancelled" });
    const res = await request(app)
      .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Booking is already cancelled");
    expect((await Event.findById(event.id))?.availableSeats).toBe(8);
  });

  it("returns not found for an unknown booking ID", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .post(`${BOOKINGS_URL}/${missingId}/cancel`)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Booking not found");
  });

  it("rejects a malformed booking ID", async () => {
    const res = await request(app)
      .post(`${BOOKINGS_URL}/not-an-id/cancel`)
      .set("Authorization", `Bearer ${tokenFor(USER_ID)}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid booking ID");
  });

  it("does not restore seats twice when cancellation requests race", async () => {
    const { booking, event } = await createBooking();
    const token = tokenFor(USER_ID);

    const responses = await Promise.all([
      request(app)
        .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),
      request(app)
        .post(`${BOOKINGS_URL}/${booking.id}/cancel`)
        .set("Authorization", `Bearer ${token}`),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      200,
      400,
    ]);
    expect((await Booking.findById(booking.id))?.status).toBe("cancelled");
    expect((await Event.findById(event.id))?.availableSeats).toBe(10);
  });
});
