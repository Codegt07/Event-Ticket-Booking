import type { EventCategory } from "../data/eventCategories";

export type BookingStatus = "confirmed" | "cancelled";

export type BookingEvent = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  imageUrl?: string;
  category: EventCategory;
  startsAt: string;
};

export type Booking = {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event: BookingEvent | null;
};

export type MyBookingsResponse = {
  bookings: Booking[];
};
