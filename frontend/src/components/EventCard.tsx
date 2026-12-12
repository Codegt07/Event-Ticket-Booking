import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FormField } from "./FormField";
import { FormNotice } from "./FormNotice";
import { eventCategories } from "../data/eventCategories";
import { postJson } from "../lib/api";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type { Event } from "../types/event";

type EventCardProps = {
  event: Event;
  accessToken: string | null;
};

type BookingResponse = {
  booking: {
    tickets: number;
  };
};

export function EventCard({ event, accessToken }: EventCardProps) {
  const [availableSeats, setAvailableSeats] = useState(event.availableSeats);
  const [tickets, setTickets] = useState("1");
  const [bookingPending, setBookingPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const categoryLabel =
    eventCategories.find((category) => category.value === event.category)
      ?.label ?? event.category;

  async function handleBooking(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault();
    const ticketCount = Number(tickets);
    if (!accessToken) {
      setError("Log in before booking tickets.");
      return;
    }
    if (
      !Number.isInteger(ticketCount) ||
      ticketCount < 1 ||
      ticketCount > availableSeats
    ) {
      setError(`Choose between 1 and ${availableSeats} tickets.`);
      return;
    }

    setError(null);
    setSuccess(null);
    setBookingPending(true);
    try {
      const response = await postJson<BookingResponse>(
        `/api/events/${event.id}/book`,
        { tickets: ticketCount },
        { accessToken }
      );
      setAvailableSeats((remaining) => remaining - response.booking.tickets);
      setTickets("1");
      setSuccess(
        `${response.booking.tickets} ${response.booking.tickets === 1 ? "ticket" : "tickets"} booked successfully.`
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to book tickets. Please try again."
      );
    } finally {
      setBookingPending(false);
    }
  }

  return (
    <article className="event-card">
      <div className="event-card__topline">
        <span className="event-card__category">{categoryLabel}</span>
        <span className="event-card__seats">
          {event.availableSeats > 0
            ? `${event.availableSeats} seats left`
            : "Sold out"}
        </span>
      </div>
      <h3 className="event-card__title">{event.name}</h3>
      <p className="event-card__venue">{event.venue}</p>
      <p className="event-card__date">
        <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
      </p>
      <div className="event-card__price">
        <strong>{formatTicketPrice(event.ticketPrice)}</strong>
        <span>per ticket</span>
      </div>
      {error && <FormNotice message={error} variant="error" />}
      {success && <FormNotice message={success} variant="success" />}
      {availableSeats > 0 ? (
        accessToken ? (
          <form className="event-booking" onSubmit={handleBooking}>
            <FormField
              id={`tickets-${event.id}`}
              label="Tickets"
              type="number"
              min="1"
              max={availableSeats}
              step="1"
              required
              value={tickets}
              onChange={(inputEvent) => setTickets(inputEvent.target.value)}
            />
            <button
              className="event-booking__button"
              type="submit"
              disabled={bookingPending}
            >
              {bookingPending ? "Booking..." : "Book tickets"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>
        ) : (
          <Link
            className="event-booking__link"
            to="/login"
            state={{ notice: "Log in to book this event." }}
          >
            Log in to book
          </Link>
        )
      ) : (
        <p className="event-card__sold-out">This event is sold out.</p>
      )}
    </article>
  );
}
