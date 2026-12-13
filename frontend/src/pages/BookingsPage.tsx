import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { FormNotice } from "../components/FormNotice";
import { SiteHeader } from "../components/SiteHeader";
import { SiteShell } from "../components/SiteShell";
import { getJson, postJson } from "../lib/api";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import { getUserRole } from "../lib/auth";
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

function MyBookings({ accessToken }: { accessToken: string | null }) {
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
    <SiteShell>
      <SiteHeader />
      <main className="px-[5.3%] pt-[77px] pb-24 max-[1020px]:px-[2%] max-[700px]:px-0 max-[700px]:pt-12 max-[700px]:pb-[62px]">
        <section className="mb-[42px] max-w-[760px] max-[700px]:mb-7">
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            The moments you’ve saved
          </p>
          <h1 className="mt-[14px] mb-4 font-editorial text-[clamp(44px,5.5vw,72px)] leading-[1.06] tracking-[-2.6px] text-ink max-[700px]:text-[clamp(42px,11vw,58px)] max-[700px]:tracking-[-1.8px]">
            My bookings.
          </h1>
          <p className="m-0 text-[17px] leading-[1.8] text-muted">
            Your tickets and plans, gathered in one place.
          </p>
        </section>

        {bookingsState.status === "unauthenticated" && (
          <section className="border border-line bg-[#fffdfa] px-7 py-[42px] text-center">
            <h2 className="mt-[7px] mb-2.5 font-editorial text-[28px] leading-[1.25] text-ink">
              Sign in to see your bookings.
            </h2>
            <p className="m-0 text-[15px] leading-[1.7] text-muted">
              Your next night out is just a moment away.
              <Link
                className="mx-auto mt-[15px] block w-fit text-sm font-bold text-crimson no-underline hover:underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                to="/login"
              >
                Log in to view your bookings
              </Link>
            </p>
          </section>
        )}

        {bookingsState.status === "loading" && (
          <p
            className="m-0 border border-line p-8 text-base text-muted"
            role="status"
          >
            Loading your bookings...
          </p>
        )}

        {bookingsState.status === "error" && (
          <FormNotice
            className="mb-[18px] mt-0"
            message={bookingsState.message}
            variant="error"
          />
        )}

        {cancellationError && (
          <FormNotice
            className="mb-[18px] mt-0"
            message={cancellationError}
            variant="error"
          />
        )}

        {bookingsState.status === "success" &&
          bookingsState.bookings.length === 0 && (
            <section className="border border-line bg-[#fffdfa] px-7 py-[42px] text-center">
              <span className="text-[28px] text-crimson" aria-hidden="true">✳</span>
              <h2 className="mt-[7px] mb-2.5 font-editorial text-[28px] leading-[1.25] text-ink">
                You haven't booked anything yet.
              </h2>
              <p className="m-0 text-[15px] leading-[1.7] text-muted">
                Find an event and make a plan you’ll look forward to.
              </p>
              <Link
                className="mt-[21px] inline-flex min-h-[54px] items-center justify-center gap-6 rounded-sm bg-crimson px-[23px] text-[15px] font-semibold text-white no-underline transition hover:-translate-y-0.5 hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                to="/events"
              >
                Explore events <span aria-hidden="true">↗</span>
              </Link>
            </section>
          )}

        {bookingsState.status === "success" &&
          bookingsState.bookings.length > 0 && (
            <section
              className="grid gap-4"
              aria-label="Your bookings"
              aria-live="polite"
            >
              {bookingsState.bookings.map((booking) => (
                <article
                  className="grid overflow-hidden border border-line bg-white md:grid-cols-[240px_minmax(0,1fr)]"
                  key={booking.id}
                >
                  {booking.event?.imageUrl ? (
                    <img
                      className="h-full min-h-[220px] w-full object-cover max-[700px]:h-[190px] max-[700px]:min-h-0"
                      src={booking.event.imageUrl}
                      alt={booking.event.name}
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className="grid min-h-[220px] place-items-center bg-[linear-gradient(135deg,#f6dfdd_0%,#f0c9c4_52%,#d99891_100%)] max-[700px]:min-h-[150px]"
                      aria-hidden="true"
                    >
                      <span className="font-editorial text-[72px] text-white/75">
                        ✳
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 px-7 py-[25px] max-[700px]:px-[18px] max-[700px]:py-[22px]">
                    <div className="flex items-start justify-between gap-6 max-[700px]:flex-col-reverse max-[700px]:gap-[13px]">
                      <div>
                        <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
                          Booking {booking.id.slice(-6)}
                        </p>
                        <h2 className="mt-[7px] mb-[5px] font-editorial text-[28px] leading-[1.2] text-ink max-[700px]:text-[25px]">
                          {booking.event?.name ?? "Event details unavailable"}
                        </h2>
                        {booking.event && (
                          <p className="m-0 text-[15px] text-muted">
                            {booking.event.venue}
                          </p>
                        )}
                      </div>
                      <span
                        className={`flex-none rounded-full px-2.5 py-[7px] text-xs font-bold tracking-[0.4px] uppercase ${
                          booking.status === "confirmed"
                            ? "bg-[#edf7f0] text-[#23613c]"
                            : "bg-crimson-wash text-[#912235]"
                        }`}
                      >
                        {booking.status === "confirmed"
                          ? "Confirmed"
                          : "Cancelled"}
                      </span>
                    </div>

                    {booking.event && (
                      <p className="mt-[14px] mb-0 text-[15px] text-muted">
                        <time dateTime={booking.event.startsAt}>
                          {formatEventDate(booking.event.startsAt)}
                        </time>
                      </p>
                    )}

                    <div className="mt-[22px] grid grid-cols-3 gap-[18px] border-t border-line pt-[17px] max-[700px]:grid-cols-2 max-[700px]:gap-4">
                      <div className="grid gap-[5px]">
                        <span className="text-[13px] text-muted">Tickets</span>
                        <strong className="text-[15px] font-bold text-ink">
                          {booking.tickets}{" "}
                          {booking.tickets === 1 ? "ticket" : "tickets"}
                        </strong>
                      </div>
                      <div className="grid gap-[5px]">
                        <span className="text-[13px] text-muted">Total</span>
                        <strong className="text-[15px] font-bold text-ink">
                          {formatTicketPrice(booking.totalPrice)}
                        </strong>
                      </div>
                      <div className="grid gap-[5px] max-[700px]:col-span-full">
                        <span className="text-[13px] text-muted">Booked</span>
                        <strong className="text-[15px] font-bold text-ink">
                          {formatEventDate(booking.bookedAt)}
                        </strong>
                      </div>
                    </div>

                    {canCancelBooking(booking) && (
                      <button
                        className="mt-[21px] min-h-[42px] cursor-pointer rounded-sm border border-[#d8b8ba] bg-white px-[14px] text-sm font-bold text-crimson transition hover:border-crimson hover:bg-[#fff5f6] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft disabled:cursor-wait disabled:opacity-70"
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancellation(booking.id)}
                      >
                        {cancellingId === booking.id
                          ? "Cancelling..."
                          : "Cancel booking"}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}
      </main>
    </SiteShell>
  );
}

export default function BookingsPage() {
  const accessToken = window.localStorage.getItem("moment.accessToken");
  if (getUserRole(accessToken) === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return <MyBookings accessToken={accessToken} />;
}
