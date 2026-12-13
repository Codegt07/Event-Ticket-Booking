import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FormField } from "./FormField";
import { FormNotice } from "./FormNotice";
import { eventCategories } from "../data/eventCategories";
import { postJson } from "../lib/api";
import { getUserRole } from "../lib/auth";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type { Event } from "../types/event";

type EventCardProps = {
  event: Event;
  accessToken: string | null;
  featured?: boolean;
};

type BookingResponse = {
  booking: {
    tickets: number;
  };
};

export function EventCard({
  event,
  accessToken,
  featured = false,
}: EventCardProps) {
  const [availableSeats, setAvailableSeats] = useState(event.availableSeats);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [tickets, setTickets] = useState("1");
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [bookingPending, setBookingPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const categoryLabel =
    eventCategories.find((category) => category.value === event.category)
      ?.label ?? event.category;
  const userRole = getUserRole(accessToken);
  const eventHasStarted = Date.parse(event.startsAt) <= currentTime;
  const canBook = availableSeats > 0 && !eventHasStarted;
  const unavailableLabel = eventHasStarted ? "Event started" : "Sold out";
  const showImage = Boolean(event.imageUrl && failedImageUrl !== event.imageUrl);
  const articleClassName = featured
    ? "group grid min-h-[390px] grid-cols-1 overflow-hidden border border-line bg-white shadow-[0_18px_48px_rgb(73_41_35_/_8%)] transition duration-200 hover:border-[#e4c3c4] hover:shadow-[0_24px_54px_rgb(73_41_35_/_13%)] min-[701px]:grid-cols-[1.08fr_0.92fr]"
    : "group flex min-h-[390px] flex-col overflow-hidden border border-line bg-white transition duration-200 hover:-translate-y-1 hover:border-[#e4c3c4] hover:shadow-[0_20px_46px_rgb(73_41_35_/_12%)]";
  const imageClassName = featured
    ? "relative h-[230px] overflow-hidden bg-[linear-gradient(135deg,#f6dfdd_0%,#f0c9c4_52%,#d99891_100%)] min-[701px]:h-full min-[701px]:min-h-[390px]"
    : "relative h-[192px] overflow-hidden bg-[linear-gradient(135deg,#f6dfdd_0%,#f0c9c4_52%,#d99891_100%)]";
  const contentClassName = featured
    ? "flex flex-col p-6 max-[700px]:p-5 min-[701px]:justify-center min-[701px]:p-9"
    : "flex flex-1 flex-col p-5";
  const titleClassName = featured
    ? "mb-3 max-w-[560px] font-editorial text-[clamp(34px,4vw,48px)] leading-[1.06] tracking-[-1.4px] text-ink"
    : "mb-2 font-editorial text-[26px] leading-[1.16] tracking-[-0.5px] text-ink";
  const venueClassName = featured
    ? "mb-3 flex items-center gap-2 text-[15px] text-muted max-[700px]:text-[14px]"
    : "mb-3 flex items-center gap-2 text-[13px] text-muted";
  const dateClassName = featured
    ? "m-0 text-[15px] leading-6 text-muted"
    : "m-0 text-[13px] leading-5 text-muted";
  const priceClassName = featured ? "mt-7 pt-5" : "mt-auto pt-4";

  useEffect(() => {
    const timeUntilStart = Date.parse(event.startsAt) - Date.now();
    if (timeUntilStart <= 0) {
      return;
    }

    const timer = window.setTimeout(
      () => setCurrentTime(Date.now()),
      Math.min(timeUntilStart, 30_000)
    );

    return () => window.clearTimeout(timer);
  }, [event.startsAt, currentTime]);

  async function handleBooking(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault();
    const ticketCount = Number(tickets);
    if (Date.parse(event.startsAt) <= Date.now()) {
      setCurrentTime(Date.now());
      setError("This event has already started.");
      return;
    }
    if (availableSeats < 1) {
      setError("This event is sold out.");
      return;
    }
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
    <article
      className={articleClassName}
      aria-label={`${featured ? "Featured event" : "Event"}: ${event.name}`}
    >
      <div className={imageClassName}>
        {showImage ? (
          <img
            className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.04]"
            src={event.imageUrl}
            alt=""
            loading="lazy"
            onError={() => setFailedImageUrl(event.imageUrl ?? null)}
          />
        ) : (
          <div
            className="absolute inset-0 overflow-hidden"
            aria-hidden="true"
          >
            <span className="absolute -top-20 -right-10 size-64 rounded-full border border-white/40" />
            <span className="absolute -top-10 -right-0 size-44 rounded-full border border-white/35" />
            <span className="absolute -right-7 -bottom-20 font-editorial text-[220px] leading-none text-white/35">
              ✳
            </span>
            <span className="absolute bottom-5 left-6 font-editorial text-[25px] italic tracking-[-0.5px] text-[#7b2936]/80">
              Make it a moment
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#281318]/40 via-transparent to-[#281318]/10" />
        <span className="absolute top-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold tracking-[0.8px] text-crimson uppercase">
          {featured ? "Featured moment" : categoryLabel}
        </span>
        <span className="absolute right-4 bottom-4 rounded-sm bg-white px-3 py-2 text-[12px] font-bold text-ink shadow-sm">
          {new Intl.DateTimeFormat("en", {
            month: "short",
            day: "numeric",
          }).format(new Date(event.startsAt))}
        </span>
      </div>

      <div className={contentClassName}>
        {featured && (
          <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
            <span className="inline-block size-[7px] rounded-full bg-crimson" />
            {categoryLabel}
          </p>
        )}
        <div className={venueClassName}>
          <span className="inline-block size-[6px] rounded-full bg-crimson" />
          {event.venue}
        </div>
        <h3 className={titleClassName}>
          {event.name}
        </h3>
        <p className={dateClassName}>
          <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
        </p>
        <div className={`flex items-end justify-between gap-3 border-t border-line ${priceClassName}`}>
          <div>
            <strong className={`${featured ? "text-[27px]" : "text-[21px]"} font-bold text-ink`}>
              {formatTicketPrice(event.ticketPrice)}
            </strong>
            <span className={`ml-1.5 text-muted ${featured ? "text-[14px]" : "text-[12px]"}`}>per ticket</span>
          </div>
          <span
            className={`text-right font-semibold ${featured ? "text-[14px]" : "text-[12px]"} ${
              availableSeats > 0 ? "text-muted" : "text-crimson"
            }`}
          >
            {availableSeats > 0
              ? `${availableSeats} seats left`
              : "Sold out"}
          </span>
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
        {userRole === "admin" ? (
          <p className="mt-4 mb-0 border-t border-line pt-3 text-[13px] leading-5 text-muted">
            {eventHasStarted
              ? "This event has started."
              : availableSeats === 0
                ? "This event is sold out."
                : "Organizer accounts can’t book tickets."}
          </p>
        ) : userRole === "user" ? (
          <form
            className="mt-4 grid grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] items-end gap-3"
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
              disabled={!canBook}
              value={tickets}
              onChange={(inputEvent) => setTickets(inputEvent.target.value)}
            />
            <button
              className="inline-flex min-h-[43px] items-center justify-center gap-[9px] rounded-sm border border-crimson bg-crimson px-3 text-center text-[13px] font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={bookingPending || !canBook}
            >
              {bookingPending
                ? "Booking..."
                : canBook
                  ? "Book tickets"
                  : unavailableLabel}
              <span className="text-base font-normal" aria-hidden="true">
                ↗
              </span>
            </button>
          </form>
        ) : canBook ? (
          <Link
            className="mt-4 inline-flex min-h-[43px] items-center justify-center gap-[9px] rounded-sm border border-crimson bg-crimson px-3 text-center text-[13px] font-bold text-white no-underline transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            to="/login"
            state={{ notice: "Log in to book this event." }}
          >
            Log in to book
          </Link>
        ) : (
          <button
            className="mt-4 inline-flex min-h-[43px] cursor-not-allowed items-center justify-center rounded-sm border border-line bg-[#f7f4f2] px-3 text-center text-[13px] font-bold text-muted"
            type="button"
            disabled
          >
            {unavailableLabel}
          </button>
        )}
      </div>
    </article>
  );
}
