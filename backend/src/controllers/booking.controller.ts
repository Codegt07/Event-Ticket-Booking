import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { Booking, IBookingDocument } from "../models/booking.model";
import { Event } from "../models/event.model";

class BookingRequestError extends Error {
  constructor(
    public readonly status: 400 | 404,
    message: string
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const serializeBooking = (booking: IBookingDocument) => ({
  id: booking._id.toString(),
  userId: booking.user.toString(),
  eventId: booking.event.toString(),
  tickets: booking.tickets,
  totalPrice: booking.totalPrice,
  bookedAt: booking.bookedAt,
  status: booking.status,
});

export const bookEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }
  const userId = req.user.id;

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  const body: unknown = req.body;
  const tickets = isRecord(body) ? body.tickets : undefined;

  if (
    typeof tickets !== "number" ||
    !Number.isInteger(tickets) ||
    tickets < 1
  ) {
    return res
      .status(400)
      .json({ message: "Tickets must be a positive whole number" });
  }

  const session = await mongoose.startSession();
  let booking: IBookingDocument | undefined;

  try {
    await session.withTransaction(async () => {
      const event = await Event.findById(req.params.id).session(session);
      if (!event) {
        throw new BookingRequestError(404, "Event not found");
      }

      const now = new Date();
      if (event.startsAt <= now) {
        throw new BookingRequestError(400, "Event has already started");
      }

      if (event.availableSeats < tickets) {
        throw new BookingRequestError(400, "Not enough seats available");
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          startsAt: { $gt: now },
          availableSeats: { $gte: tickets },
        },
        { $inc: { availableSeats: -tickets } },
        { returnDocument: "after", session }
      );

      if (!updatedEvent) {
        const currentEvent = await Event.findById(req.params.id).session(
          session
        );
        if (!currentEvent) {
          throw new BookingRequestError(404, "Event not found");
        }
        if (currentEvent.startsAt <= new Date()) {
          throw new BookingRequestError(400, "Event has already started");
        }
        throw new BookingRequestError(400, "Not enough seats available");
      }

      const [createdBooking] = await Booking.create(
        [
          {
            user: userId,
            event: updatedEvent._id,
            tickets,
            totalPrice: event.ticketPrice * tickets,
            bookedAt: now,
            status: "confirmed",
          },
        ],
        { session }
      );
      booking = createdBooking;
    });

    if (!booking) {
      return next(new Error("Booking transaction completed without a booking"));
    }

    return res.status(201).json({
      message: "Booking confirmed",
      booking: serializeBooking(booking),
    });
  } catch (error) {
    if (error instanceof BookingRequestError) {
      return res.status(error.status).json({ message: error.message });
    }

    return next(error);
  } finally {
    await session.endSession();
  }
};

export const getMyBookings = async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const bookings = await Booking.find({ user: req.user.id }).sort({
    bookedAt: -1,
  });
  const events = await Event.find({
    _id: { $in: bookings.map((booking) => booking.event) },
  }).select("eventCode name venue category startsAt");
  const eventsById = new Map(
    events.map((event) => [event._id.toString(), event])
  );

  return res.status(200).json({
    bookings: bookings.map((booking) => {
      const event = eventsById.get(booking.event.toString());

      return {
        ...serializeBooking(booking),
        event: event
          ? {
              id: event._id.toString(),
              eventCode: event.eventCode,
              name: event.name,
              venue: event.venue,
              category: event.category,
              startsAt: event.startsAt,
            }
          : null,
      };
    }),
  });
};
