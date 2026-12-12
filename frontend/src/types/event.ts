import type { EventCategory } from "../data/eventCategories";

export type Event = {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  imageUrl?: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  availableSeats: number;
};

export type EventSearchResponse = {
  events: Event[];
};
