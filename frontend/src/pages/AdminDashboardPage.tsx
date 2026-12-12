import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminPortalDenied, AdminPortalLayout } from "../components/AdminPortalLayout";
import { FormNotice } from "../components/FormNotice";
import { getJson } from "../lib/api";
import { getUserRole } from "../lib/auth";
import { formatEventDate, formatTicketPrice } from "../lib/format";
import type { Event, EventSearchResponse } from "../types/event";

function AdminDashboard({ accessToken }: { accessToken: string }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const availableSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0
  );
  const categoryCount = new Set(events.map((event) => event.category)).size;

  return (
    <AdminPortalLayout>
      <main>
        <section className="mb-9">
          <p className="m-0 text-xs font-bold tracking-[1.6px] text-crimson uppercase">
            Overview
          </p>
          <h1 className="mt-3 mb-3 font-editorial text-[clamp(42px,5vw,62px)] leading-[1.08] tracking-[-2px] text-ink max-[700px]:text-[42px]">
            Dashboard.
          </h1>
          <p className="m-0 text-base leading-7 text-muted">
            A quick view of your upcoming events and available tickets.
          </p>
        </section>

        {error && <FormNotice message={error} variant="error" />}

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
              <Link
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-sm border border-crimson px-4 text-sm font-bold text-crimson no-underline hover:bg-crimson hover:text-white focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
                to="/admin/events"
              >
                Create your first event
              </Link>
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
