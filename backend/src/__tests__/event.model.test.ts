import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Event, IEvent } from "../models/event.model";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
  quiet: true,
});

const MONGO_URI = process.env.MONGO_URI_TEST;

const validEvent: IEvent = {
  eventCode: "EVT-2027-001",
  name: "Summer Sounds",
  venue: "Riverside Park",
  category: "concert",
  startsAt: new Date("2030-07-14T18:00:00.000Z"),
  ticketPrice: 75.5,
  availableSeats: 200,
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

  await eventsCollection().deleteMany({});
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
});

describe("Event model", () => {
  it("creates an event with required fields and canonicalizes its event code", async () => {
    const event = await Event.create({
      ...validEvent,
      eventCode: "  evt-2027-001 ",
    });

    expect(event.id).toBeDefined();
    expect(event.eventCode).toBe("EVT-2027-001");
    expect(event.name).toBe(validEvent.name);
    expect(event.venue).toBe(validEvent.venue);
    expect(event.category).toBe(validEvent.category);
    expect(event.startsAt.toISOString()).toBe(validEvent.startsAt.toISOString());
    expect(event.ticketPrice).toBe(validEvent.ticketPrice);
    expect(event.availableSeats).toBe(validEvent.availableSeats);
  });

  it("requires the event code, name, venue, category, start time, price, and seats", async () => {
    const event = new Event({});

    await expect(event.validate()).rejects.toMatchObject({
      name: "ValidationError",
      errors: {
        eventCode: expect.anything(),
        name: expect.anything(),
        venue: expect.anything(),
        category: expect.anything(),
        startsAt: expect.anything(),
        ticketPrice: expect.anything(),
        availableSeats: expect.anything(),
      },
    });
  });

  it.each(["festival", ""])("rejects unsupported event category %s", async (category) => {
    const event = new Event({ ...validEvent, category });

    await expect(event.validate()).rejects.toMatchObject({
      name: "ValidationError",
      errors: { category: expect.anything() },
    });
  });

  it("rejects a negative ticket price", async () => {
    const event = new Event({ ...validEvent, ticketPrice: -1 });

    await expect(event.validate()).rejects.toMatchObject({
      name: "ValidationError",
      errors: { ticketPrice: expect.anything() },
    });
  });

  it.each([-1, 1.5])("rejects invalid available seat count %s", async (availableSeats) => {
    const event = new Event({ ...validEvent, availableSeats });

    await expect(event.validate()).rejects.toMatchObject({
      name: "ValidationError",
      errors: { availableSeats: expect.anything() },
    });
  });

  it("allows zero-priced events and zero available seats", async () => {
    const event = await Event.create({
      ...validEvent,
      eventCode: "EVT-FREE-001",
      ticketPrice: 0,
      availableSeats: 0,
    });

    expect(event.ticketPrice).toBe(0);
    expect(event.availableSeats).toBe(0);
  });

  it("enforces unique event codes in the database", async () => {
    await Event.create(validEvent);

    await expect(
      Event.create({ ...validEvent, name: "Duplicate code event" })
    ).rejects.toMatchObject({ code: 11000 });
  });
});
