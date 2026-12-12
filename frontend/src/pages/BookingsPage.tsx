import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FormNotice } from "../components/FormNotice";
import { SiteHeader } from "../components/SiteHeader";
import { getJson, postJson } from "../lib/api";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type {
  Booking,
  BookingStatus,
  MyBookingsResponse,
} from "../types/booking";

type BookingsState =
  | { status: "unauthenticated" }
  | { status: "loading" }
  | { status: "success"; bookings: Booking[] }
  | { status: "error"; message: string };

type CancellationResponse = {
  booking: {
    id: string;
    status: BookingStatus;
  };
};

function canCancelBooking(booking: Booking) {
  return (
    booking.status === "confirmed" &&
    booking.event !== null &&
    Date.parse(booking.event.startsAt) > Date.now()
  );
}

export default function BookingsPage() {
  const accessToken = window.localStorage.getItem("moment.accessToken");
  const [bookingsState, setBookingsState] = useState<BookingsState>(() =>
    accessToken ? { status: "loading" } : { status: "unauthenticated" }
  );
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancellationError, setCancellationError] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const token = accessToken;
    const controller = new AbortController();
    async function loadBookings() {
      try {
        const response = await getJson<MyBookingsResponse>(
          "/api/bookings/me",
          { accessToken: token, signal: controller.signal }
        );
        if (!controller.signal.aborted) {
          setBookingsState({ status: "success", bookings: response.bookings });
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setBookingsState({
            status: "error",
            message:
              requestError instanceof Error
                ? requestError.message
                : "Unable to load your bookings. Please try again.",
          });
        }
      }
    }

    void loadBookings();
    return () => controller.abort();
  }, [accessToken]);

  async function handleCancellation(bookingId: string) {
    if (!accessToken) {
      return;
    }

    setCancellationError(null);
    setCancellingId(bookingId);
    try {
      const response = await postJson<CancellationResponse>(
        `/api/bookings/${bookingId}/cancel`,
        {},
        { accessToken }
      );
      setBookingsState((current) =>
        current.status === "success"
          ? {
              ...current,
              bookings: current.bookings.map((booking) =>
                booking.id === bookingId
                  ? { ...booking, status: response.booking.status }
                  : booking
              ),
            }
          : current
      );
    } catch (requestError) {
      setCancellationError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to cancel this booking. Please try again."
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="site-shell">
      <SiteHeader />
      <main className="bookings-main">
        <section className="bookings-intro">
          <p className="eyebrow">The moments you’ve saved</p>
          <h1>My bookings.</h1>
          <p>Your tickets and plans, gathered in one place.</p>
        </section>

        {bookingsState.status === "unauthenticated" && (
          <section className="bookings-message">
            <h2>Sign in to see your bookings.</h2>
            <p>
              Your next night out is just a moment away.
              <Link to="/login">Log in to view your bookings</Link>
            </p>
          </section>
        )}

        {bookingsState.status === "loading" && (
          <p className="bookings-loading" role="status">
            Loading your bookings...
          </p>
        )}

        {bookingsState.status === "error" && (
          <FormNotice message={bookingsState.message} variant="error" />
        )}

        {cancellationError && (
          <FormNotice message={cancellationError} variant="error" />
        )}

        {bookingsState.status === "success" &&
          bookingsState.bookings.length === 0 && (
            <section className="bookings-message">
              <span aria-hidden="true">✳</span>
              <h2>You haven't booked anything yet.</h2>
              <p>Find an event and make a plan you’ll look forward to.</p>
              <Link className="button button--red" to="/events">
                Explore events <span aria-hidden="true">↗</span>
              </Link>
            </section>
          )}

        {bookingsState.status === "success" &&
          bookingsState.bookings.length > 0 && (
            <section
              className="booking-list"
              aria-label="Your bookings"
              aria-live="polite"
            >
              {bookingsState.bookings.map((booking) => (
                <article className="booking-card" key={booking.id}>
                  <div className="booking-card__heading">
                    <div>
                      <p className="eyebrow">Booking {booking.id.slice(-6)}</p>
                      <h2>
                        {booking.event?.name ?? "Event details unavailable"}
                      </h2>
                      {booking.event && (
                        <p className="booking-card__venue">
                          {booking.event.venue}
                        </p>
                      )}
                    </div>
                    <span
                      className={`booking-status booking-status--${booking.status}`}
                    >
                      {booking.status === "confirmed" ? "Confirmed" : "Cancelled"}
                    </span>
                  </div>

                  {booking.event && (
                    <p className="booking-card__date">
                      <time dateTime={booking.event.startsAt}>
                        {formatEventDate(booking.event.startsAt)}
                      </time>
                    </p>
                  )}

                  <div className="booking-card__details">
                    <div>
                      <span>Tickets</span>
                      <strong>
                        {booking.tickets}{" "}
                        {booking.tickets === 1 ? "ticket" : "tickets"}
                      </strong>
                    </div>
                    <div>
                      <span>Total</span>
                      <strong>{formatTicketPrice(booking.totalPrice)}</strong>
                    </div>
                    <div>
                      <span>Booked</span>
                      <strong>{formatEventDate(booking.bookedAt)}</strong>
                    </div>
                  </div>

                  {canCancelBooking(booking) && (
                    <button
                      className="booking-card__cancel"
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancellation(booking.id)}
                    >
                      {cancellingId === booking.id
                        ? "Cancelling..."
                        : "Cancel booking"}
                    </button>
                  )}
                </article>
              ))}
            </section>
          )}
      </main>
    </div>
  );
}
