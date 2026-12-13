import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SiteHeader } from "../components/SiteHeader";
import { SiteShell } from "../components/SiteShell";
import { eventCategories } from "../data/eventCategories";
import { getJson } from "../lib/api";
import type { EventSearchResponse } from "../types/event";

type EventFilters = {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
};

function filtersFromParams(params: URLSearchParams): EventFilters {
  return {
    name: params.get("name") ?? "",
    venue: params.get("venue") ?? "",
    category: params.get("category") ?? "",
    startDate: params.get("startDate") ?? "",
    endDate: params.get("endDate") ?? "",
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
  };
}

type EventFiltersFormProps = {
  initialFilters: EventFilters;
  onSubmit: (filters: EventFilters) => void;
  onClear: () => void;
};

type SearchState =
  | { query: string; status: "loading" }
  | {
      query: string;
      status: "success";
      events: EventSearchResponse["events"];
    }
  | { query: string; status: "error"; error: string };

function EventFiltersForm({
  initialFilters,
  onSubmit,
  onClear,
}: EventFiltersFormProps) {
  const [filters, setFilters] = useState(initialFilters);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeFilterCount = Object.entries(filters).filter(
    ([name, value]) => name !== "name" && value.trim()
  ).length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (showMoreFilters && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!showMoreFilters && dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [showMoreFilters]);

  function updateFilter(name: keyof EventFilters, value: string) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowMoreFilters(false);
    onSubmit(filters);
  }

  function handleClear() {
    setFilters({
      name: "",
      venue: "",
      category: "",
      startDate: "",
      endDate: "",
      minPrice: "",
      maxPrice: "",
    });
    setShowMoreFilters(false);
    onClear();
  }

  return (
    <form
      className="relative grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded border border-line bg-[#fffdfa] p-2 max-[700px]:grid-cols-[minmax(0,1fr)_auto]"
      onSubmit={handleSubmit}
    >
      <div className="min-w-0">
        <label className="sr-only" htmlFor="event-name">
          Event name
        </label>
        <input
          className="min-h-11 w-full rounded-sm border border-transparent bg-transparent px-3 text-base text-ink outline-none transition placeholder:text-muted focus:border-crimson focus:ring-4 focus:ring-crimson-wash"
          id="event-name"
          type="search"
          placeholder="Search events, artists or venues"
          value={filters.name}
          onChange={(event) => updateFilter("name", event.target.value)}
        />
      </div>
      <button
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:col-start-1"
        type="submit"
      >
        Search <span aria-hidden="true">↗</span>
      </button>
      <button
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-line bg-white px-4 text-sm font-bold text-ink transition hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:col-start-2"
        type="button"
        aria-expanded={showMoreFilters}
        aria-haspopup="dialog"
        aria-controls="event-more-filters"
        onClick={() => setShowMoreFilters(true)}
      >
        <svg
          aria-hidden="true"
          className="size-4"
          fill="none"
          viewBox="0 0 20 20"
        >
          <path
            d="M3 5h14M5.5 10h9M8 15h4"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
        </svg>
        Filters
        {activeFilterCount > 0 && (
          <span className="text-crimson">({activeFilterCount})</span>
        )}
      </button>

      <dialog
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(640px,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-md border border-line bg-[#fffdfa] p-0 text-ink shadow-2xl backdrop:bg-black/50"
        id="event-more-filters"
        ref={dialogRef}
        aria-labelledby="event-filters-title"
        onClose={() => setShowMoreFilters(false)}
        onCancel={(event) => {
          event.preventDefault();
          setShowMoreFilters(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            setShowMoreFilters(false);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setShowMoreFilters(false);
          }
        }}
      >
        <div className="flex items-start justify-between gap-5 border-b border-line px-6 py-5 max-[700px]:px-4">
          <div>
            <h2
              className="m-0 font-editorial text-[28px] leading-tight text-ink"
              id="event-filters-title"
            >
              Refine your search
            </h2>
            <p className="mt-2 mb-0 text-sm text-muted">
              Narrow events by category, venue, date or price.
            </p>
          </div>
          <button
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-xl text-ink hover:border-crimson hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft"
            type="button"
            aria-label="Close filters"
            onClick={() => setShowMoreFilters(false)}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="grid gap-5 px-6 py-6 sm:grid-cols-2 max-[700px]:px-4">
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
              value={filters.category}
              onChange={(event) => updateFilter("category", event.target.value)}
            >
              <option value="">All categories</option>
              {eventCategories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          <FormField
            id="event-venue"
            label="Venue"
            type="search"
            value={filters.venue}
            onChange={(event) => updateFilter("venue", event.target.value)}
          />
          <FormField
            id="event-start-date"
            label="From"
            type="date"
            value={filters.startDate}
            onChange={(event) => updateFilter("startDate", event.target.value)}
          />
          <FormField
            id="event-end-date"
            label="To"
            type="date"
            value={filters.endDate}
            onChange={(event) => updateFilter("endDate", event.target.value)}
          />
          <FormField
            id="event-min-price"
            label="Minimum price (INR)"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={filters.minPrice}
            onChange={(event) => updateFilter("minPrice", event.target.value)}
          />
          <FormField
            id="event-max-price"
            label="Maximum price (INR)"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={filters.maxPrice}
            onChange={(event) => updateFilter("maxPrice", event.target.value)}
          />
        </div>
        <div className="sticky bottom-0 flex items-center justify-between gap-4 border-t border-line bg-[#fffdfa] px-6 py-4 max-[700px]:px-4">
          <button
            className="min-h-11 rounded-sm px-3 text-sm font-semibold text-muted underline underline-offset-2 hover:text-crimson focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-crimson-soft"
            type="button"
            onClick={handleClear}
          >
            Clear all
          </button>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-sm bg-crimson px-5 text-sm font-bold text-white transition hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
            type="submit"
          >
            Apply filters
          </button>
        </div>
      </dialog>
    </form>
  );
}

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const accessToken = window.localStorage.getItem("moment.accessToken");
  const [searchState, setSearchState] = useState<SearchState>(() => ({
    query,
    status: "loading",
  }));
  const currentSearch = searchState.query === query ? searchState : undefined;
  const loading =
    currentSearch === undefined || currentSearch.status === "loading";
  const events =
    currentSearch?.status === "success" ? currentSearch.events : [];
  const error =
    currentSearch?.status === "error" ? currentSearch.error : null;

  useEffect(() => {
    const controller = new AbortController();
    const path = query
      ? `/api/events/search?${query}`
      : "/api/events/search";

    async function loadEvents() {
      try {
        const response = await getJson<EventSearchResponse>(
          path,
          { signal: controller.signal }
        );
        if (!controller.signal.aborted) {
          setSearchState({
            query,
            status: "success",
            events: response.events,
          });
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setSearchState({
            query,
            status: "error",
            error:
              requestError instanceof Error
                ? requestError.message
                : "Unable to load events. Please try again.",
          });
        }
      }
    }

    void loadEvents();

    return () => controller.abort();
  }, [query]);

  function handleSearch(filters: EventFilters) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
      const trimmedValue = value.trim();
      if (trimmedValue) {
        params.set(key, trimmedValue);
      }
    }

    setSearchParams(params);
  }

  return (
    <SiteShell>
      <SiteHeader />
      <main className="px-[5.3%] pt-[38px] pb-24 max-[1020px]:px-[2%] max-[700px]:px-0 max-[700px]:pt-6 max-[700px]:pb-[62px]">
        <section className="relative mb-7 flex min-h-[330px] items-end overflow-hidden rounded-sm bg-ink px-8 py-8 shadow-[0_20px_60px_rgb(52_24_28_/_15%)] sm:min-h-[380px] sm:px-11 sm:py-10 max-[700px]:min-h-[300px] max-[700px]:px-5 max-[700px]:py-6">
          <img
            className="absolute inset-0 size-full object-cover"
            src="https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1800&q=90"
            alt="A crowd at a live event"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1c1114]/85 via-[#1c1114]/55 to-[#1c1114]/10 max-[700px]:bg-gradient-to-t max-[700px]:from-[#1c1114]/85 max-[700px]:via-[#1c1114]/40 max-[700px]:to-transparent" />
          <div className="relative z-10 max-w-[690px]">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-[1.55px] text-white/90 uppercase backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-[#ffb7bd]" aria-hidden="true" />
              A plan worth leaving home for
            </p>
            <h1 className="m-0 font-editorial text-[clamp(44px,6vw,76px)] leading-[0.98] tracking-[-2.8px] text-white max-[700px]:text-[clamp(42px,11vw,58px)] max-[700px]:tracking-[-1.8px]">
              Find your next <em className="font-normal text-[#ffc3c8]">moment.</em>
            </h1>
            <p className="mt-4 mb-0 max-w-[570px] text-[15px] leading-7 text-white/80 sm:text-base">
              From live music to new ideas, explore what’s happening and make
              room for a great night out.
            </p>
          </div>
          <span className="absolute top-7 right-7 hidden rounded-full border border-white/30 bg-black/20 px-4 py-2 text-xs font-semibold tracking-wide text-white/90 backdrop-blur sm:inline-flex">
            LIVE · LOCAL · UNFORGETTABLE
          </span>
        </section>

        <EventFiltersForm
          key={query}
          initialFilters={filtersFromParams(new URLSearchParams(query))}
          onSubmit={handleSearch}
          onClear={() => setSearchParams(new URLSearchParams())}
        />

        <section
          className="mt-8 max-[700px]:mt-7"
          aria-labelledby="event-results-title"
          aria-live="polite"
        >
          <div className="mb-6">
            <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
              Coming up
            </p>
            <h2
              className="mt-[7px] mb-0 font-editorial text-[32px] leading-[1.2] tracking-[-0.8px] text-ink max-[700px]:text-[29px]"
              id="event-results-title"
            >
              {loading
                ? "Looking for events"
                : `${events.length} ${events.length === 1 ? "event" : "events"} to explore`}
            </h2>
          </div>

          {loading && (
            <p
              className="m-0 border border-line p-8 text-base text-muted"
              role="status"
            >
              Finding events for you...
            </p>
          )}
          {error && <FormNotice message={error} variant="error" />}
          {!loading && !error && events.length === 0 && (
            <div className="border border-line bg-[#fffdfa] px-6 py-[42px] text-center">
              <span className="text-[28px] text-crimson" aria-hidden="true">✳</span>
              <h3 className="mt-[11px] mb-[7px] font-editorial text-[25px] leading-[1.25] text-ink">
                No events match those filters.
              </h3>
              <p className="m-0 text-[15px] text-muted">
                Try a different search or clear a filter to see more.
              </p>
            </div>
          )}
          {!loading && !error && events.length > 0 && (
            <div className="grid gap-9">
              <EventCard
                event={events[0]}
                key={`${events[0].id}-${events[0].availableSeats}`}
                accessToken={accessToken}
                featured
              />
              {events.length > 1 && (
                <div>
                  <div className="mb-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="m-0 text-xs font-bold tracking-[1.5px] text-crimson uppercase">
                        Keep exploring
                      </p>
                      <h3 className="mt-2 mb-0 font-editorial text-[27px] leading-tight text-ink">
                        More moments ahead
                      </h3>
                    </div>
                    <span className="text-sm text-muted max-[700px]:hidden">
                      {events.length - 1} more to discover
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-[18px] max-[1020px]:grid-cols-2 max-[700px]:grid-cols-1 max-[700px]:gap-[13px]">
                    {events.slice(1).map((event) => (
                      <EventCard
                        event={event}
                        key={`${event.id}-${event.availableSeats}`}
                        accessToken={accessToken}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </SiteShell>
  );
}
