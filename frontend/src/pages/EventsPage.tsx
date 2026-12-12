import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { FormField } from "../components/FormField";
import { FormNotice } from "../components/FormNotice";
import { SiteHeader } from "../components/SiteHeader";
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
    <form className="event-filters" onSubmit={handleSubmit}>
      <div className="event-filters__heading">
        <div>
          <p className="eyebrow">Find the right event</p>
          <h2>What sounds good?</h2>
        </div>
        <button
          className="event-filters__clear"
          type="button"
          onClick={handleClear}
        >
          Clear filters
        </button>
      </div>

      <div className="event-filters__grid">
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
        <div className="form-field">
          <label className="form-field__label" htmlFor="event-category">
            Category
          </label>
          <select
            className="form-field__input"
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
      <div className="event-filters__actions">
        <p>Leave a field blank to keep that filter open.</p>
        <button className="event-search-button" type="submit">
          Search events <span aria-hidden="true">↗</span>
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
    <div className="site-shell">
      <SiteHeader />
      <main className="events-main">
        <section className="events-intro">
          <p className="eyebrow">Make a plan worth leaving home for</p>
          <h1>Find your next moment.</h1>
          <p>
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
          className="event-results"
          aria-labelledby="event-results-title"
          aria-live="polite"
        >
          <div className="event-results__heading">
            <p className="eyebrow">Coming up</p>
            <h2 id="event-results-title">
              {loading
                ? "Looking for events"
                : `${events.length} ${events.length === 1 ? "event" : "events"} to explore`}
            </h2>
          </div>

          {loading && (
            <p className="event-results__state" role="status">
              Finding events for you...
            </p>
          )}
          {error && <FormNotice message={error} variant="error" />}
          {!loading && !error && events.length === 0 && (
            <div className="event-results__empty">
              <span aria-hidden="true">✳</span>
              <h3>No events match those filters.</h3>
              <p>Try a different search or clear a filter to see more.</p>
            </div>
          )}
          {!loading && !error && events.length > 0 && (
            <div className="event-grid">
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
    </div>
  );
}
