import { eventCategories } from "../data/eventCategories";
import type { Event } from "../types/event";

const eventDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const priceFormatter = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

type EventCardProps = {
  event: Event;
};

export function EventCard({ event }: EventCardProps) {
  const categoryLabel =
    eventCategories.find((category) => category.value === event.category)
      ?.label ?? event.category;
  const eventDate = new Date(event.startsAt);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? "Date to be announced"
    : eventDateFormatter.format(eventDate);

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
        <time dateTime={event.startsAt}>{formattedDate}</time>
      </p>
      <div className="event-card__price">
        <strong>{priceFormatter.format(event.ticketPrice)}</strong>
        <span>per ticket</span>
      </div>
    </article>
  );
}
