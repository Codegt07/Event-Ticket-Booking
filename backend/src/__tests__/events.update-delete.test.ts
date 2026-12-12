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
const JWT_SECRET = "test-only-jwt-secret-for-event-update-delete-tests";
const originalJwtSecret = process.env.JWT_SECRET;
const EVENTS_URL = "/api/events";
const eventDetails: IEvent = {
  ownerId: "admin-456",
  eventCode: "EVT-2030-101",
  name: "Original Event",
  venue: "Main Hall",
  category: "concert",
  startsAt: new Date("2030-08-20T19:00:00.000Z"),
  ticketPrice: 80,
  availableSeats: 150,
};

const eventsCollection = () => mongoose.connection.collection("events");
const tokenFor = (role: "user" | "admin") =>
  jwt.sign({ role }, JWT_SECRET, { subject: `${role}-456`, expiresIn: "1h" });
const tokenForOtherAdmin = () =>
  jwt.sign({ role: "admin" }, JWT_SECRET, {
    subject: "admin-other",
    expiresIn: "1h",
  });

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

describe("PUT /api/events/:id", () => {
  it("requires authentication", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .send({ ...eventDetails, name: "Updated Event" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it("rejects updates from regular users", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("user")}`)
      .send({ ...eventDetails, name: "Updated Event" });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
    expect((await Event.findById(event.id))?.name).toBe(eventDetails.name);
  });

  it("allows an admin to update and persist event details", async () => {
    const event = await Event.create(eventDetails);
    const updatedDetails = {
      ...eventDetails,
      eventCode: "evt-2030-102",
      name: "Updated Event",
      venue: "Grand Hall",
      category: "theatre",
      ticketPrice: 95,
      availableSeats: 250,
    };

    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send(updatedDetails);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Event updated successfully");
    expect(res.body.event).toMatchObject({
      id: event.id,
      eventCode: "EVT-2030-102",
      name: "Updated Event",
      venue: "Grand Hall",
      category: "theatre",
      ticketPrice: 95,
      availableSeats: 250,
    });
    expect((await Event.findById(event.id))?.name).toBe("Updated Event");
  });

  it("prevents an admin from updating another admin's event", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenForOtherAdmin()}`)
      .send({ ...eventDetails, name: "Unauthorized Update" });

    expect(res.status).toBe(404);
    expect((await Event.findById(event.id))?.name).toBe(eventDetails.name);
  });

  it("rejects invalid event details without changing the saved event", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...eventDetails, category: "festival" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event details");
    expect((await Event.findById(event.id))?.name).toBe(eventDetails.name);
  });

  it("rejects an event code that belongs to another event", async () => {
    const event = await Event.create(eventDetails);
    await Event.create({ ...eventDetails, eventCode: "EVT-2030-102" });

    const res = await request(app)
      .put(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...eventDetails, eventCode: "EVT-2030-102" });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Event code already exists");
    expect((await Event.findById(event.id))?.eventCode).toBe(
      eventDetails.eventCode
    );
  });

  it("returns not found for an unknown event ID", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .put(`${EVENTS_URL}/${missingId}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...eventDetails, name: "Updated Event" });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Event not found");
  });

  it("rejects a malformed event ID", async () => {
    const res = await request(app)
      .put(`${EVENTS_URL}/not-an-id`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`)
      .send({ ...eventDetails, name: "Updated Event" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event ID");
  });
});

describe("DELETE /api/events/:id", () => {
  it("requires authentication", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app).delete(`${EVENTS_URL}/${event.id}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it("rejects deletion from regular users", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .delete(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("user")}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Insufficient permissions");
    expect(await Event.exists({ _id: event.id })).not.toBeNull();
  });

  it("allows an admin to delete an event", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .delete(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Event deleted successfully");
    expect(await Event.exists({ _id: event.id })).toBeNull();
  });

  it("prevents an admin from deleting another admin's event", async () => {
    const event = await Event.create(eventDetails);
    const res = await request(app)
      .delete(`${EVENTS_URL}/${event.id}`)
      .set("Authorization", `Bearer ${tokenForOtherAdmin()}`);

    expect(res.status).toBe(404);
    expect(await Event.exists({ _id: event.id })).not.toBeNull();
  });

  it("returns not found when deleting an unknown event", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .delete(`${EVENTS_URL}/${missingId}`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Event not found");
  });

  it("rejects a malformed event ID", async () => {
    const res = await request(app)
      .delete(`${EVENTS_URL}/not-an-id`)
      .set("Authorization", `Bearer ${tokenFor("admin")}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid event ID");
  });
});
