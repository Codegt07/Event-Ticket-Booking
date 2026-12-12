import { useEffect, useState, type FormEvent } from "react";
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

  function updateFilter(name: keyof EventFilters, value: string) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    onClear();
  }

  return (
    <form
      className="rounded border border-line bg-[#fffdfa] p-[31px] max-[700px]:px-[18px] max-[700px]:py-[23px]"
      onSubmit={handleSubmit}
    >
      <div className="mb-[25px] flex items-center justify-between gap-5 max-[700px]:items-start">
        <div>
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            Find the right event
          </p>
          <h2 className="mt-1.5 mb-0 font-editorial text-[28px] leading-[1.2] text-ink max-[700px]:text-[25px]">
            What sounds good?
          </h2>
        </div>
        <button
          className="cursor-pointer border-0 bg-transparent py-2 text-sm font-semibold text-crimson underline underline-offset-[3px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft"
          type="button"
          onClick={handleClear}
        >
          Clear filters
        </button>
      </div>

      <div className="grid grid-cols-4 gap-x-4 gap-y-5 max-[1020px]:grid-cols-2 max-[700px]:grid-cols-1 max-[700px]:gap-4">
        <FormField
          id="event-name"
          label="Event name"
          type="search"
          value={filters.name}
          onChange={(event) => updateFilter("name", event.target.value)}
        />
        <FormField
          id="event-venue"
          label="Venue"
          type="search"
          value={filters.venue}
          onChange={(event) => updateFilter("venue", event.target.value)}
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
          label="Minimum price"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={filters.minPrice}
          onChange={(event) => updateFilter("minPrice", event.target.value)}
        />
        <FormField
          id="event-max-price"
          label="Maximum price"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={filters.maxPrice}
          onChange={(event) => updateFilter("maxPrice", event.target.value)}
        />
      </div>
      <div className="mt-6 flex items-center justify-between gap-5 border-t border-line pt-5 max-[700px]:items-stretch max-[700px]:flex-col">
        <p className="m-0 text-[13px] leading-[1.5] text-muted">
          Leave a field blank to keep that filter open.
        </p>
        <button
          className="inline-flex min-h-[49px] items-center justify-center gap-5 rounded-sm border-0 bg-crimson px-[18px] text-[15px] font-bold text-white transition hover:-translate-y-px hover:bg-crimson-dark focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-crimson-soft max-[700px]:w-full"
          type="submit"
        >
          Search events <span className="text-lg font-normal" aria-hidden="true">↗</span>
        </button>
      </div>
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
      <main className="px-[5.3%] pt-[77px] pb-24 max-[1020px]:px-[2%] max-[700px]:px-0 max-[700px]:pt-12 max-[700px]:pb-[62px]">
        <section className="mb-[42px] max-w-[760px] max-[700px]:mb-7">
          <p className="m-0 text-xs font-bold tracking-[1.65px] text-crimson uppercase">
            Make a plan worth leaving home for
          </p>
          <h1 className="mt-[14px] mb-4 font-editorial text-[clamp(44px,5.5vw,72px)] leading-[1.06] tracking-[-2.6px] text-ink max-[700px]:text-[clamp(42px,11vw,58px)] max-[700px]:tracking-[-1.8px]">
            Find your next moment.
          </h1>
          <p className="m-0 max-w-[610px] text-[17px] leading-[1.8] text-muted max-[700px]:text-base">
            From live music to new ideas, explore what’s happening and make
            room for a great night out.
          </p>
        </section>

        <EventFiltersForm
          key={query}
          initialFilters={filtersFromParams(new URLSearchParams(query))}
          onSubmit={handleSearch}
          onClear={() => setSearchParams(new URLSearchParams())}
        />

        <section
          className="mt-[62px] max-[700px]:mt-[45px]"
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
            <div className="grid grid-cols-3 gap-[18px] max-[1020px]:grid-cols-2 max-[700px]:grid-cols-1 max-[700px]:gap-[13px]">
              {events.map((event) => (
                <EventCard
                  event={event}
                  key={`${event.id}-${event.availableSeats}`}
                  accessToken={accessToken}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </SiteShell>
  );
}
