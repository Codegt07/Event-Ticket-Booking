import mongoose, { Document, Model, Schema } from "mongoose";

export const EVENT_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface IEvent {
  ownerId?: string;
  eventCode: string;
  name: string;
  venue: string;
  imageUrl?: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: number;
  availableSeats: number;
}

export interface IEventDocument extends IEvent, Document {}

const eventSchema = new Schema<IEventDocument>(
  {
    ownerId: {
      type: String,
      ref: "User",
      index: true,
    },
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator: (value: string) => {
          if (!value) {
            return true;
          }
          try {
            const url = new URL(value);
            return (
              (url.protocol === "http:" || url.protocol === "https:") &&
              !url.username &&
              !url.password
            );
          } catch {
            return false;
          }
        },
        message: "Image URL must be a valid HTTP or HTTPS URL",
      },
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Available seats must be a whole number",
      },
    },
  },
  { timestamps: true }
);

export const Event: Model<IEventDocument> =
  mongoose.models.Event ||
  mongoose.model<IEventDocument>("Event", eventSchema);
