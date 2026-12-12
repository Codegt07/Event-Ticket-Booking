import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import {
  EVENT_CATEGORIES,
  Event,
  EventCategory,
  IEventDocument,
} from "../models/event.model";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isDuplicateKeyError = (
  error: unknown
): error is { code: number } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

const isEventCategory = (value: string): value is EventCategory =>
  EVENT_CATEGORIES.some((category) => category === value);

const readOptionalQueryString = (
  value: unknown
): string | null | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  return value.trim();
};

const parseOptionalDate = (
  value: string | null | undefined,
  includeDayEnd = false
): Date | null | undefined => {
  if (value === undefined || value === null) {
    return value;
  }

  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    return null;
  }

  const date = new Date(timestamp);
  if (includeDayEnd && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
};

const parseOptionalPrice = (value: unknown): number | null | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const serializeEvent = (event: IEventDocument) => ({
  id: event._id.toString(),
  eventCode: event.eventCode,
  name: event.name,
  venue: event.venue,
  ...(event.imageUrl ? { imageUrl: event.imageUrl } : {}),
  category: event.category,
  startsAt: event.startsAt,
  ticketPrice: event.ticketPrice,
  availableSeats: event.availableSeats,
});

export const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const body: unknown = req.body;
  if (!isRecord(body)) {
    return res.status(400).json({ message: "Invalid event details" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const event = new Event({
      ownerId: req.user.id,
      eventCode: body.eventCode,
      name: body.name,
      venue: body.venue,
      imageUrl: body.imageUrl,
      category: body.category,
      startsAt: body.startsAt,
      ticketPrice: body.ticketPrice,
      availableSeats: body.availableSeats,
    });
    await event.save();

    return res.status(201).json({
      message: "Event created successfully",
      event: serializeEvent(event),
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: "Invalid event details" });
    }

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: "Event code already exists" });
    }

    return next(error);
  }
};

export const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  const body: unknown = req.body;
  if (!isRecord(body)) {
    return res.status(400).json({ message: "Invalid event details" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const event = await Event.findOne({
      _id: req.params.id,
      ownerId: req.user.id,
    });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    event.set({
      eventCode: body.eventCode,
      name: body.name,
      venue: body.venue,
      imageUrl: body.imageUrl,
      category: body.category,
      startsAt: body.startsAt,
      ticketPrice: body.ticketPrice,
      availableSeats: body.availableSeats,
    });
    await event.save();

    return res.status(200).json({
      message: "Event updated successfully",
      event: serializeEvent(event),
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: "Invalid event details" });
    }

    if (isDuplicateKeyError(error)) {
      return res.status(409).json({ message: "Event code already exists" });
    }

    return next(error);
  }
};

export const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.user.id,
    });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({ message: "Event deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

export const addEventSeats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  const body: unknown = req.body;
  if (
    !isRecord(body) ||
    typeof body.seats !== "number" ||
    !Number.isInteger(body.seats) ||
    body.seats < 1
  ) {
    return res
      .status(400)
      .json({ message: "Seats must be a positive whole number" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, ownerId: req.user.id },
      { $inc: { availableSeats: body.seats } },
      { returnDocument: "after", runValidators: true }
    );

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({
      message: "Seats added successfully",
      event: serializeEvent(event),
    });
  } catch (error) {
    return next(error);
  }
};

export const listUpcomingEvents = async (_req: Request, res: Response) => {
  const events = await Event.find({ startsAt: { $gt: new Date() } }).sort({
    startsAt: 1,
  });

  return res.status(200).json({ events: events.map(serializeEvent) });
};

export const listOwnedEvents = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const events = await Event.find({ ownerId: req.user.id }).sort({
    startsAt: 1,
  });

  return res.status(200).json({ events: events.map(serializeEvent) });
};

export const searchEvents = async (req: Request, res: Response) => {
  const name = readOptionalQueryString(req.query.name);
  const venue = readOptionalQueryString(req.query.venue);
  const categoryValue = readOptionalQueryString(req.query.category);
  const category =
    categoryValue === undefined || categoryValue === null
      ? categoryValue
      : categoryValue.toLowerCase();
  const startDateValue = readOptionalQueryString(req.query.startDate);
  const endDateValue = readOptionalQueryString(req.query.endDate);
  const startDate = parseOptionalDate(startDateValue);
  const endDate = parseOptionalDate(endDateValue, true);
  const minPrice = parseOptionalPrice(req.query.minPrice);
  const maxPrice = parseOptionalPrice(req.query.maxPrice);

  if (
    name === null ||
    venue === null ||
    category === null ||
    startDateValue === null ||
    endDateValue === null ||
    startDate === null ||
    endDate === null ||
    minPrice === null ||
    maxPrice === null ||
    (category !== undefined && !isEventCategory(category)) ||
    (startDate !== undefined &&
      endDate !== undefined &&
      startDate > endDate) ||
    (minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice)
  ) {
    return res.status(400).json({ message: "Invalid search filters" });
  }

  const priceRange = {
    ...(minPrice !== undefined ? { $gte: minPrice } : {}),
    ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
  };
  const filter = {
    startsAt: {
      $gt: new Date(),
      ...(startDate ? { $gte: startDate } : {}),
      ...(endDate ? { $lte: endDate } : {}),
    },
    ...(name
      ? { name: { $regex: new RegExp(escapeRegex(name), "i") } }
      : {}),
    ...(venue
      ? { venue: { $regex: new RegExp(escapeRegex(venue), "i") } }
      : {}),
    ...(category ? { category } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? { ticketPrice: priceRange }
      : {}),
  };

  const events = await Event.find(filter).sort({ startsAt: 1 });
  return res.status(200).json({ events: events.map(serializeEvent) });
};
