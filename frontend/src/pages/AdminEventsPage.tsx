import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AdminPortalDenied,
  AdminPortalLayout,
} from "../components/AdminPortalLayout";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SubmitButton } from "../components/SubmitButton";
import { eventCategories, type EventCategory } from "../data/eventCategories";
import { deleteJson, getJson, postJson, putJson } from "../lib/api";
import { getUserRole } from "../lib/auth";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type { Event, EventSearchResponse } from "../types/event";

type EventForm = {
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

const emptyForm = (): EventForm => ({
  eventCode: "",
  name: "",
  venue: "",
  imageUrl: "",
  category: "concert",
  startsAt: "",
  ticketPrice: "",
  availableSeats: "",
});

function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function AdminEventsDashboard({ accessToken }: { accessToken: string }) {
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [addingSeatsEventId, setAddingSeatsEventId] = useState<string | null>(
    null
  );
  const [seatsToAdd, setSeatsToAdd] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingSeats, setAddingSeats] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
              : "Unable to load events. Please try again."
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
    const dialog = editDialogRef.current;
    if (!dialog) return;

    if (editingEventId && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!editingEventId && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [editingEventId]);

  function updateField<Key extends keyof EventForm>(
    key: Key,
    value: EventForm[Key]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEditing(event: Event) {
    setEditingEventId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      imageUrl: event.imageUrl ?? "",
      category: event.category,
      startsAt: toLocalDateTime(event.startsAt),
      ticketPrice: String(event.ticketPrice),
      availableSeats: String(event.availableSeats),
    });
    setError(null);
    setNotice(null);
  }

  function resetForm() {
    setEditingEventId(null);
    setForm(emptyForm());
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    setError(null);
    setNotice(null);

    if (!editingEventId) {
      setError("Select an event to edit before saving.");
      return;
    }

    const startsAt = new Date(form.startsAt);
    const ticketPrice = Number(form.ticketPrice);
    const availableSeats = Number(form.availableSeats);
    if (
      Number.isNaN(startsAt.getTime()) ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0 ||
      !Number.isInteger(availableSeats) ||
      availableSeats < 0
    ) {
      setError("Enter a valid date, price, and whole number of seats.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        eventCode: form.eventCode,
        name: form.name,
        venue: form.venue,
        imageUrl: form.imageUrl.trim() || undefined,
        category: form.category,
        startsAt: startsAt.toISOString(),
        ticketPrice,
        availableSeats,
      };
      const response = await putJson<EventMutationResponse>(
        `/api/events/${editingEventId}`,
        payload,
        { accessToken }
      );
      setEvents((current) =>
        current.map((event) =>
          event.id === editingEventId ? response.event : event
        )
      );
      setNotice("Event updated successfully.");
      setEditingEventId(null);
      setForm(emptyForm());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save the event. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!eventToDelete) {
      return;
    }

    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      await deleteJson<{ message: string }>(
        `/api/events/${eventToDelete.id}`,
        { accessToken }
      );
      setEvents((current) =>
        current.filter((event) => event.id !== eventToDelete.id)
      );
      setNotice("Event deleted successfully.");
      if (editingEventId === eventToDelete.id) {
        resetForm();
      }
      setEventToDelete(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete the event. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddSeats(eventId: string) {
    const seats = Number(seatsToAdd);
    if (!Number.isInteger(seats) || seats < 1) {
      setError("Enter a positive whole number of seats.");
      return;
    }

    setError(null);
    setNotice(null);
    setAddingSeats(true);
    try {
      const response = await postJson<EventMutationResponse>(
        `/api/events/${eventId}/add-seats`,
        { seats },
        { accessToken }
      );
      setEvents((current) =>
        current.map((event) =>
          event.id === eventId ? response.event : event
        )
      );
      setNotice("Seats added successfully.");
      setAddingSeatsEventId(null);
      setSeatsToAdd("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to add seats. Please try again."
      );
    } finally {
      setAddingSeats(false);
    }
  }

  const isEditing = editingEventId !== null;

  return (
    <AdminPortalLayout>
      <main className="px-[5.3%] pt-[77px] pb-24 max-[1020px]:px-[2%] max-[700px]:px-0 max-[700px]:pt-12 max-[700px]:pb-[62px]">
        <section className="mb-[38px] max-w-[760px]">
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            Event administration
          </p>
          <h1 className="mt-[14px] mb-4 font-editorial text-[clamp(44px,5.5vw,72px)] leading-[1.06] tracking-[-2.6px] text-ink max-[700px]:text-[clamp(42px,11vw,58px)] max-[700px]:tracking-[-1.8px]">
            Manage events.
          </h1>
          <p className="m-0 text-[17px] leading-[1.8] text-muted">
            Update event details and manage available seats.
          </p>
        </section>

        {error && !isEditing && <FormNotice message={error} variant="error" />}
        {notice && <FormNotice message={notice} variant="success" />}

        <section aria-labelledby="managed-events-title">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="m-0 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
                Your listings
              </p>
              <h2
                className="mt-2 mb-0 font-editorial text-[32px] leading-tight text-ink"
                id="managed-events-title"
              >
                {loading
                  ? "Loading events"
                  : `${events.length} ${events.length === 1 ? "event" : "events"}`}
              </h2>
            </div>
            <Link
              className="text-sm font-bold text-crimson no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
              to="/events"
            >
              View discovery page
            </Link>
          </div>

          {loading && (
            <p className="m-0 border border-line p-6 text-base text-muted" role="status">
              Loading events...
            </p>
          )}
          {!loading && events.length === 0 && (
            <div className="border border-line bg-[#fffdfa] px-6 py-9 text-center">
              <h3 className="mt-0 mb-2 font-editorial text-[25px] text-ink">
                No upcoming events yet.
              </h3>
              <p className="m-0 text-[15px] text-muted">
                Use the Dashboard to create your first event.
              </p>
            </div>
          )}
          {!loading && events.length > 0 && (
            <div className="grid gap-4">
              {events.map((event) => (
                <article
                  className="border border-line bg-white p-6 max-[700px]:p-5"
                  key={event.id}
                >
                  <div className="flex items-start justify-between gap-5 max-[700px]:flex-col">
                    <div>
                      <p className="m-0 text-xs font-bold tracking-[1.4px] text-crimson uppercase">
                        {event.eventCode} ·{" "}
                        {eventCategories.find(
                          (category) => category.value === event.category
                        )?.label ?? event.category}
                      </p>
                      <h3 className="mt-2 mb-1 font-editorial text-[27px] leading-tight text-ink">
                        {event.name}
                      </h3>
                      <p className="m-0 text-[15px] text-muted">
                        {event.venue} · {formatEventDate(event.startsAt)}
                      </p>
                    </div>
                    <div className="text-left min-[701px]:text-right">
                      <p className="m-0 text-[21px] font-bold text-ink">
                        {formatTicketPrice(event.ticketPrice)}
                      </p>
                      <p className="m-0 text-sm text-muted">
                        {event.availableSeats} seats available
                      </p>
                    </div>
                  </div>
                  {event.imageUrl && (
                    <img
                      className="mt-4 h-32 w-full rounded-sm object-cover"
                      src={event.imageUrl}
                      alt=""
                      loading="lazy"
                    />
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <button
                      className="min-h-10 rounded-sm border border-line bg-white px-4 text-sm font-bold text-ink hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                      type="button"
                      onClick={() => startEditing(event)}
                    >
                      Edit
                    </button>
                    <button
                      className="min-h-10 rounded-sm border border-line bg-white px-4 text-sm font-bold text-ink hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:opacity-70"
                      type="button"
                      disabled={addingSeats}
                      onClick={() => {
                        setAddingSeatsEventId((current) =>
                          current === event.id ? null : event.id
                        );
                        setSeatsToAdd("");
                        setError(null);
                        setNotice(null);
                      }}
                    >
                      {addingSeatsEventId === event.id
                        ? "Close add seats"
                        : "Add seats"}
                    </button>
                    <button
                      className="min-h-10 rounded-sm border border-[#e7c7cb] bg-white px-4 text-sm font-bold text-crimson hover:bg-[#fff5f6] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                      type="button"
                      onClick={() => setEventToDelete(event)}
                    >
                      Delete
                    </button>
                    {eventToDelete?.id === event.id && (
                      <div
                        className="flex flex-wrap items-center gap-3"
                        role="group"
                        aria-label={`Confirm deleting ${event.name}`}
                      >
                        <span className="text-sm text-muted">
                          Delete this event? This cannot be undone.
                        </span>
                        <button
                          className="min-h-10 rounded-sm bg-crimson px-4 text-sm font-bold text-white hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:opacity-70"
                          type="button"
                          disabled={deleting}
                          onClick={() => void handleDelete()}
                        >
                          {deleting ? "Deleting..." : "Confirm delete"}
                        </button>
                        <button
                          className="min-h-10 rounded-sm border border-line bg-white px-4 text-sm font-bold text-muted hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                          type="button"
                          disabled={deleting}
                          onClick={() => setEventToDelete(null)}
                        >
                          Keep event
                        </button>
                      </div>
                    )}
                  </div>
                  {addingSeatsEventId === event.id && (
                    <form
                      className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4"
                      aria-label={`Add seats to ${event.name}`}
                      onSubmit={(submitEvent) => {
                        submitEvent.preventDefault();
                        void handleAddSeats(event.id);
                      }}
                    >
                      <div className="w-full max-w-[190px]">
                        <FormField
                          id={`seats-to-add-${event.id}`}
                          label="Seats to add"
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={seatsToAdd}
                          onChange={(inputEvent) =>
                            setSeatsToAdd(inputEvent.target.value)
                          }
                        />
                      </div>
                      <button
                        className="inline-flex min-h-12 items-center justify-center rounded-sm bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-75"
                        type="submit"
                        disabled={addingSeats}
                      >
                        {addingSeats ? "Adding seats..." : "Confirm add seats"}
                      </button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <dialog
          ref={editDialogRef}
          className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(720px,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-md border border-line bg-[#fffdfa] p-0 text-ink shadow-2xl backdrop:bg-black/55"
          aria-labelledby="event-edit-title"
          onCancel={(cancelEvent) => {
            cancelEvent.preventDefault();
            resetForm();
          }}
          onClick={(clickEvent) => {
            if (clickEvent.target === clickEvent.currentTarget) {
              resetForm();
            }
          }}
        >
          {isEditing && (
            <>
              <div className="flex items-start justify-between gap-5 border-b border-line px-7 py-5 max-[700px]:px-5">
                <div>
                  <p className="m-0 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
                    Update listing
                  </p>
                  <h2
                    className="mt-2 mb-0 font-editorial text-[30px] leading-tight text-ink"
                    id="event-edit-title"
                  >
                    Edit event details
                  </h2>
                </div>
                <button
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xl text-ink hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft"
                  type="button"
                  aria-label="Close edit dialog"
                  disabled={saving}
                  onClick={resetForm}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <form
                className="grid gap-5 px-7 py-6 max-[700px]:px-5"
                onSubmit={handleSubmit}
              >
                {error && (
                  <FormNotice
                    className="m-0"
                    message={error}
                    variant="error"
                  />
                )}
                <div className="grid grid-cols-2 gap-5 max-[700px]:grid-cols-1">
                  <FormField
                    id="event-code"
                    label="Event code"
                    required
                    value={form.eventCode}
                    onChange={(event) =>
                      updateField("eventCode", event.target.value)
                    }
                  />
                  <FormField
                    id="event-name"
                    label="Event name"
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                  />
                  <FormField
                    id="event-venue"
                    label="Venue"
                    required
                    value={form.venue}
                    onChange={(event) =>
                      updateField("venue", event.target.value)
                    }
                  />
                  <FormField
                    id="event-image-url"
                    label="Image URL (optional)"
                    type="url"
                    maxLength={2048}
                    placeholder="https://example.com/event-photo.jpg"
                    value={form.imageUrl}
                    onChange={(event) =>
                      updateField("imageUrl", event.target.value)
                    }
                  />
                  <div className="grid gap-2">
                    <label
                      className="text-sm font-semibold text-ink"
                      htmlFor="event-category"
                    >
                      Category
                    </label>
                    <select
                      className="min-h-12 w-full rounded-sm border border-[#ddd6d2] bg-white px-3 text-base text-ink outline-none transition focus:border-crimson focus:ring-4 focus:ring-crimson-wash"
                      id="event-category"
                      value={form.category}
                      onChange={(event) => {
                        const category = eventCategories.find(
                          (option) => option.value === event.target.value
                        );
                        if (category) {
                          updateField("category", category.value);
                        }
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
                    id="event-starts-at"
                    label="Start date and time"
                    type="datetime-local"
                    required
                    value={form.startsAt}
                    onChange={(event) =>
                      updateField("startsAt", event.target.value)
                    }
                  />
                  <FormField
                    id="event-ticket-price"
                    label="Ticket price (INR)"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(event) =>
                      updateField("ticketPrice", event.target.value)
                    }
                  />
                  <FormField
                    id="event-available-seats"
                    label="Available seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.availableSeats}
                    onChange={(event) =>
                      updateField("availableSeats", event.target.value)
                    }
                  />
                </div>
                <div className="flex justify-end gap-3 border-t border-line pt-5">
                  <button
                    className="min-h-11 rounded-sm border border-line bg-white px-4 text-sm font-semibold text-muted hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:opacity-70"
                    type="button"
                    disabled={saving}
                    onClick={resetForm}
                  >
                    Cancel edit
                  </button>
                  <SubmitButton
                    loading={saving}
                    loadingLabel="Saving event..."
                  >
                    Save changes
                  </SubmitButton>
                </div>
              </form>
            </>
          )}
        </dialog>
      </main>
    </AdminPortalLayout>
  );
}

export default function AdminEventsPage() {
  const accessToken = window.localStorage.getItem("moment.accessToken");
  if (!accessToken || getUserRole(accessToken) !== "admin") {
    return <AdminPortalDenied />;
  }

  return <AdminEventsDashboard accessToken={accessToken} />;
}
