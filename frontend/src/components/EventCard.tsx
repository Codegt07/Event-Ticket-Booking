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
    <article className="flex min-h-[258px] flex-col border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#e4c3c4] hover:shadow-[0_16px_38px_rgb(73_41_35_/_8%)]">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold tracking-[0.9px] text-crimson uppercase">
          {categoryLabel}
        </span>
        <span className="text-[13px] text-muted">
          {availableSeats > 0
            ? `${availableSeats} seats left`
            : "Sold out"}
        </span>
      </div>
      <h3 className="mt-6 mb-1.5 font-editorial text-[26px] leading-[1.2] tracking-[-0.5px] text-ink">
        {event.name}
      </h3>
      <p className="m-0 text-[15px] text-muted">{event.venue}</p>
      <p className="mt-[17px] mb-[22px] text-sm text-muted">
        <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
      </p>
      <div className="mt-auto flex items-baseline gap-[7px] border-t border-line pt-4 text-[13px] text-muted">
        <strong className="text-[21px] font-bold text-ink">
          {formatTicketPrice(event.ticketPrice)}
        </strong>
        <span>per ticket</span>
      </div>
      {error && (
        <FormNotice
          className="mt-4 mb-0"
          message={error}
          variant="error"
        />
      )}
      {success && (
        <FormNotice
          className="mt-4 mb-0"
          message={success}
          variant="success"
        />
      )}
      {availableSeats > 0 ? (
        accessToken ? (
          <form
            className="mt-[17px] grid grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] items-end gap-3 max-[700px]:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)]"
            onSubmit={handleBooking}
          >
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
              className="inline-flex min-h-[43px] items-center justify-center gap-[9px] rounded-sm border border-crimson bg-crimson px-3 text-center text-[13px] font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-75"
              type="submit"
              disabled={bookingPending}
            >
              {bookingPending ? "Booking..." : "Book tickets"}
              <span className="text-base font-normal" aria-hidden="true">
                ↗
              </span>
            </button>
          </form>
        ) : (
          <Link
            className="mt-[17px] inline-flex min-h-[43px] items-center justify-center gap-[9px] rounded-sm border border-crimson bg-crimson px-3 text-center text-[13px] font-bold text-white no-underline transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/login"
            state={{ notice: "Log in to book this event." }}
          >
            Log in to book
          </Link>
        )
      ) : (
        <p className="mt-5 mb-0 text-sm font-bold text-crimson">
          This event is sold out.
        </p>
      )}
    </article>
  );
}
