import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AdminPortalDenied, AdminPortalLayout } from "../components/AdminPortalLayout";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { eventCategories, type EventCategory } from "../data/eventCategories";
import { getJson, postJson } from "../lib/api";
import { getUserRole } from "../lib/auth";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type { Event, EventSearchResponse } from "../types/event";

type NewEventForm = {
  eventCode: string;
  name: string;
  venue: string;
  imageUrl: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: string;
  availableSeats: string;
};

type EventMutationResponse = {
  event: Event;
};

const emptyEventForm = (): NewEventForm => ({
  eventCode: "",
  name: "",
  venue: "",
  imageUrl: "",
  category: "concert",
  startsAt: "",
  ticketPrice: "",
  availableSeats: "",
});

function AdminDashboard({ accessToken }: { accessToken: string }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const [newEvent, setNewEvent] = useState<NewEventForm>(emptyEventForm);
  const [loading, setLoading] = useState(true);
  const [savingEvent, setSavingEvent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const response = await getJson<EventSearchResponse>(
          "/api/events/mine",
          { accessToken, signal: controller.signal }
        );
        if (!controller.signal.aborted) {
          setEvents(response.events);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load event summaries. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadEvents();
    return () => controller.abort();
  }, [accessToken]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isAddEventOpen && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!isAddEventOpen && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [isAddEventOpen]);

  const availableSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0
  );
  const categoryCount = new Set(events.map((event) => event.category)).size;

  function updateNewEvent<Key extends keyof NewEventForm>(
    key: Key,
    value: NewEventForm[Key]
  ) {
    setNewEvent((current) => ({ ...current, [key]: value }));
  }

  async function handleCreateEvent(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    setModalError(null);
    setNotice(null);

    const startsAt = new Date(newEvent.startsAt);
    const ticketPrice = Number(newEvent.ticketPrice);
    const availableSeats = Number(newEvent.availableSeats);
    if (
      Number.isNaN(startsAt.getTime()) ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0 ||
      !Number.isInteger(availableSeats) ||
      availableSeats < 0
    ) {
      setModalError("Enter a valid date, price, and whole number of seats.");
      return;
    }

    setSavingEvent(true);
    try {
      const response = await postJson<EventMutationResponse>(
        "/api/events",
        {
          ...newEvent,
          imageUrl: newEvent.imageUrl.trim() || undefined,
          startsAt: startsAt.toISOString(),
          ticketPrice,
          availableSeats,
        },
        { accessToken }
      );
      setEvents((current) =>
        [...current, response.event].sort(
          (left, right) =>
            Date.parse(left.startsAt) - Date.parse(right.startsAt)
        )
      );
      setNewEvent(emptyEventForm());
      setIsAddEventOpen(false);
      setNotice("Event created successfully.");
    } catch (requestError) {
      setModalError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to create the event. Please try again."
      );
    } finally {
      setSavingEvent(false);
    }
  }

  return (
    <AdminPortalLayout>
      <main>
        <section className="mb-9 flex items-end justify-between gap-6 max-[700px]:items-start max-[700px]:flex-col">
          <div>
            <p className="m-0 text-xs font-bold tracking-[1.6px] text-crimson uppercase">
              Overview
            </p>
            <h1 className="mt-3 mb-3 font-editorial text-[clamp(42px,5vw,62px)] leading-[1.08] tracking-[-2px] text-ink max-[700px]:text-[42px]">
              Dashboard.
            </h1>
            <p className="m-0 text-base leading-7 text-muted">
              A quick view of your upcoming events and available tickets.
            </p>
          </div>
          <button
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-sm bg-crimson px-4 text-sm font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            type="button"
            onClick={() => {
              setModalError(null);
              setIsAddEventOpen(true);
            }}
          >
            Add event <span aria-hidden="true">+</span>
          </button>
        </section>

        {error && <FormNotice message={error} variant="error" />}
        {notice && <FormNotice message={notice} variant="success" />}

        <section aria-label="Event summary" className="grid grid-cols-3 gap-4 max-[700px]:grid-cols-1">
          {[
            { label: "Upcoming events", value: loading ? "—" : events.length },
            { label: "Tickets available", value: loading ? "—" : availableSeats },
            { label: "Categories represented", value: loading ? "—" : categoryCount },
          ].map((stat) => (
            <article
              className="border border-line bg-white px-5 py-5"
              key={stat.label}
            >
              <p className="m-0 text-[13px] font-semibold text-muted">
                {stat.label}
              </p>
              <p className="mt-3 mb-0 font-editorial text-[38px] leading-none text-ink">
                {stat.value}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-10" aria-labelledby="upcoming-title">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="m-0 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
                Coming up
              </p>
              <h2
                className="mt-2 mb-0 font-editorial text-[30px] leading-tight text-ink"
                id="upcoming-title"
              >
                Upcoming events
              </h2>
            </div>
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-sm bg-crimson px-4 text-sm font-bold text-white no-underline hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
              to="/admin/events"
            >
              Manage events
            </Link>
          </div>

          {loading && (
            <p className="m-0 border border-line p-6 text-base text-muted" role="status">
              Loading dashboard...
            </p>
          )}
          {!loading && events.length === 0 && (
            <div className="border border-line bg-[#fffdfa] px-6 py-9 text-center">
              <h3 className="mt-0 mb-2 font-editorial text-[25px] text-ink">
                Your portal is ready.
              </h3>
              <p className="m-0 text-[15px] leading-6 text-muted">
                Create an event to start filling your upcoming schedule.
              </p>
              <button
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-sm border border-crimson px-4 text-sm font-bold text-crimson transition hover:bg-crimson hover:text-white focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                type="button"
                onClick={() => {
                  setModalError(null);
                  setIsAddEventOpen(true);
                }}
              >
                Create your first event
              </button>
            </div>
          )}
          {!loading && events.length > 0 && (
            <div className="grid gap-3">
              {events.slice(0, 5).map((event) => (
                <article
                  className="flex items-center justify-between gap-5 border border-line bg-white px-5 py-4 max-[700px]:items-start max-[700px]:flex-col max-[700px]:gap-2"
                  key={event.id}
                >
                  <div>
                    <h3 className="m-0 font-editorial text-[21px] leading-tight text-ink">
                      {event.name}
                    </h3>
                    <p className="mt-1 mb-0 text-sm text-muted">
                      {event.venue} · {formatEventDate(event.startsAt)}
                    </p>
                  </div>
                  <div className="text-right max-[700px]:text-left">
                    <p className="m-0 text-sm font-bold text-ink">
                      {formatTicketPrice(event.ticketPrice)}
                    </p>
                    <p className="mt-1 mb-0 text-xs text-muted">
                      {event.availableSeats} seats left
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <dialog
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(720px,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-md border border-line bg-[#fffdfa] p-0 text-ink shadow-2xl backdrop:bg-black/55"
        ref={dialogRef}
        aria-labelledby="add-event-title"
        onClose={() => setIsAddEventOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          setIsAddEventOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsAddEventOpen(false);
          }
        }}
      >
        <div className="flex items-start justify-between gap-5 border-b border-line px-7 py-5 max-[700px]:px-5">
          <div>
            <p className="m-0 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
              New listing
            </p>
            <h2
              className="mt-2 mb-0 font-editorial text-[30px] leading-tight text-ink"
              id="add-event-title"
            >
              Add an event
            </h2>
          </div>
          <button
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xl text-ink hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft"
            type="button"
            aria-label="Close add event dialog"
            onClick={() => setIsAddEventOpen(false)}
          >
            ×
          </button>
        </div>
        <form
          className="grid gap-5 px-7 py-6 max-[700px]:px-5"
          onSubmit={handleCreateEvent}
        >
          {modalError && (
            <FormNotice className="m-0" message={modalError} variant="error" />
          )}
          <div className="grid grid-cols-2 gap-5 max-[700px]:grid-cols-1">
            <FormField
              id="dashboard-event-code"
              label="Event code"
              required
              value={newEvent.eventCode}
              onChange={(event) =>
                updateNewEvent("eventCode", event.target.value)
              }
            />
            <FormField
              id="dashboard-event-name"
              label="Event name"
              required
              value={newEvent.name}
              onChange={(event) => updateNewEvent("name", event.target.value)}
            />
            <FormField
              id="dashboard-event-venue"
              label="Venue"
              required
              value={newEvent.venue}
              onChange={(event) => updateNewEvent("venue", event.target.value)}
            />
            <FormField
              id="dashboard-event-image"
              label="Image URL (optional)"
              type="url"
              value={newEvent.imageUrl}
              onChange={(event) =>
                updateNewEvent("imageUrl", event.target.value)
              }
            />
            <div className="grid gap-2">
              <label
                className="text-sm font-semibold text-ink"
                htmlFor="dashboard-event-category"
              >
                Category
              </label>
              <select
                className="min-h-12 w-full rounded-sm border border-[#ddd6d2] bg-white px-3 text-base text-ink outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson-wash"
                id="dashboard-event-category"
                value={newEvent.category}
                onChange={(event) => {
                  const category = eventCategories.find(
                    (option) => option.value === event.target.value
                  );
                  if (category) updateNewEvent("category", category.value);
                }}
              >
                {eventCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
            <FormField
              id="dashboard-event-start"
              label="Start date and time"
              type="datetime-local"
              required
              value={newEvent.startsAt}
              onChange={(event) =>
                updateNewEvent("startsAt", event.target.value)
              }
            />
            <FormField
              id="dashboard-event-price"
              label="Ticket price (INR)"
              type="number"
              min="0"
              step="0.01"
              required
              value={newEvent.ticketPrice}
              onChange={(event) =>
                updateNewEvent("ticketPrice", event.target.value)
              }
            />
            <FormField
              id="dashboard-event-seats"
              label="Available seats"
              type="number"
              min="0"
              step="1"
              required
              value={newEvent.availableSeats}
              onChange={(event) =>
                updateNewEvent("availableSeats", event.target.value)
              }
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-line pt-5">
            <button
              className="min-h-11 rounded-sm border border-line bg-white px-4 text-sm font-semibold text-muted hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:opacity-70"
              type="button"
              disabled={savingEvent}
              onClick={() => setIsAddEventOpen(false)}
            >
              Cancel
            </button>
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-sm bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-75"
              type="submit"
              disabled={savingEvent}
            >
              {savingEvent ? "Creating event..." : "Create event"}
            </button>
          </div>
        </form>
      </dialog>
    </AdminPortalLayout>
  );
}

export default function AdminDashboardPage() {
  const accessToken = window.localStorage.getItem("moment.accessToken");
  if (!accessToken || getUserRole(accessToken) !== "admin") {
    return <AdminPortalDenied />;
  }

  return <AdminDashboard accessToken={accessToken} />;
}
