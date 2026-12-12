import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { Event } from "../models/event.model";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isDuplicateKeyError = (
  error: unknown
): error is { code: number } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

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
    const event = new Event({
      eventCode: body.eventCode,
      name: body.name,
      venue: body.venue,
      category: body.category,
      startsAt: body.startsAt,
      ticketPrice: body.ticketPrice,
      availableSeats: body.availableSeats,
    });
    await event.save();

    return res.status(201).json({
      message: "Event created successfully",
      event: {
        id: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt,
        ticketPrice: event.ticketPrice,
        availableSeats: event.availableSeats,
      },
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
