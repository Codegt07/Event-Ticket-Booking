import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app";
import { Event, EventCategory } from "../models/event.model";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;
const EVENTS_URL = "/api/events";
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const dateFromNow = (days: number) =>
  new Date(Date.now() + days * DAY_IN_MS);

const seedEvent = (
  eventCode: string,
  name: string,
  venue: string,
  category: EventCategory,
  daysFromNow: number,
  ticketPrice: number
) =>
  Event.create({
    eventCode,
    name,
    venue,
    category,
    startsAt: dateFromNow(daysFromNow),
    ticketPrice,
    availableSeats: 100,
  });

const seedEvents = async () => {
  await seedEvent(
    "EVT-JAZZ-BLUE",
    "Jazz Night",
    "Blue Hall",
    "concert",
    3,
    40
  );
  await seedEvent(
    "EVT-JAZZ-RED",
    "Jazz Conference",
    "Red Hall",
    "conference",
    10,
    100
  );
  await seedEvent(
    "EVT-THEATRE-BLUE",
    "Theatre Night",
    "Blue Hall",
    "theatre",
    20,
    75
  );
  await seedEvent(
    "EVT-PAST-JAZZ",
    "Past Jazz Jam",
    "Blue Hall",
    "concert",
    -1,
    10
  );
};

const eventsCollection = () => mongoose.connection.collection("events");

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

  await Event.init();
});

beforeEach(async () => {
  await eventsCollection().deleteMany({});
  await seedEvents();
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await eventsCollection().deleteMany({});
    await mongoose.connection.close();
  }
});

describe("GET /api/events", () => {
  it("lists only upcoming events in start-time order without requiring authentication", async () => {
    const res = await request(app).get(EVENTS_URL);

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-BLUE", "EVT-JAZZ-RED", "EVT-THEATRE-BLUE"]);
  });
});

describe("GET /api/events/search", () => {
  it("searches event names case-insensitively", async () => {
    const res = await request(app).get(`${EVENTS_URL}/search?name=jAzZ`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-BLUE", "EVT-JAZZ-RED"]);
  });

  it("searches venues case-insensitively", async () => {
    const res = await request(app).get(`${EVENTS_URL}/search?venue=blue`);

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-BLUE", "EVT-THEATRE-BLUE"]);
  });

  it("filters by category", async () => {
    const res = await request(app).get(
      `${EVENTS_URL}/search?category=conference`
    );

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-RED"]);
  });

  it("filters by inclusive start-date range", async () => {
    const startDate = dateFromNow(5).toISOString();
    const endDate = dateFromNow(15).toISOString();
    const res = await request(app).get(
      `${EVENTS_URL}/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
    );

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-RED"]);
  });

  it("includes the full end date when filtering by date-only values", async () => {
    const conference = await Event.findOne({ eventCode: "EVT-JAZZ-RED" });
    expect(conference).not.toBeNull();
    if (!conference) {
      throw new Error("Expected seeded conference event");
    }

    const dateOnly = conference.startsAt.toISOString().slice(0, 10);
    const res = await request(app).get(
      `${EVENTS_URL}/search?startDate=${dateOnly}&endDate=${dateOnly}`
    );

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-RED"]);
  });

  it("filters by inclusive ticket-price range", async () => {
    const res = await request(app).get(
      `${EVENTS_URL}/search?minPrice=70&maxPrice=80`
    );

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-THEATRE-BLUE"]);
  });

  it("combines name, venue, category, date, and price filters", async () => {
    const startDate = dateFromNow(5).toISOString();
    const endDate = dateFromNow(15).toISOString();
    const res = await request(app).get(
      `${EVENTS_URL}/search?name=jazz&venue=red&category=conference&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}&minPrice=90&maxPrice=110`
    );

    expect(res.status).toBe(200);
    expect(res.body.events.map((event: { eventCode: string }) => event.eventCode))
      .toEqual(["EVT-JAZZ-RED"]);
  });

  it.each([
    ["unsupported category", "category=festival"],
    ["invalid start date", "startDate=not-a-date"],
    ["reversed date range", "startDate=2030-07-15&endDate=2030-07-10"],
    ["invalid minimum price", "minPrice=not-a-price"],
    ["reversed price range", "minPrice=100&maxPrice=50"],
  ])("returns a validation error for %s", async (_case, query) => {
    const res = await request(app).get(`${EVENTS_URL}/search?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });
});
