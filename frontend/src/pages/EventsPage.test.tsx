import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";

const mockFetch = vi.fn();
const storedValues = new Map<string, string>();
const localStorageMock = {
  clear: () => storedValues.clear(),
  getItem: (key: string) => storedValues.get(key) ?? null,
  removeItem: (key: string) => storedValues.delete(key),
  setItem: (key: string, value: string) => storedValues.set(key, value),
};

const jsonResponse = (body: unknown, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => body,
});

const event = {
  id: "event-1",
  eventCode: "EVT-101",
  name: "Live in the Garden",
  venue: "Riverside Hall",
  category: "concert",
  startsAt: "2030-07-14T19:00:00.000Z",
  ticketPrice: 75.5,
  availableSeats: 18,
};

beforeEach(() => {
  window.history.replaceState({}, "", "/events");
  storedValues.clear();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: localStorageMock,
  });
  vi.stubGlobal("fetch", mockFetch);
  mockFetch.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  storedValues.clear();
  window.history.replaceState({}, "", "/");
});

describe("event discovery", () => {
  it("loads and displays event details from the public search endpoint", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
    expect(screen.getByText("Riverside Hall")).toBeInTheDocument();
    expect(screen.getByText("75.50")).toBeInTheDocument();
    expect(screen.getByText("per ticket")).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/search",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("applies a category passed from a landing-page link", async () => {
    window.history.replaceState({}, "", "/events?category=concert");
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    expect(await screen.findByLabelText("Category")).toHaveValue("concert");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/search?category=concert",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("opens the selected category from a landing-page shortcut", async () => {
    window.history.replaceState({}, "", "/");
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    fireEvent.click(screen.getByRole("link", { name: /live music/i }));

    expect(await screen.findByLabelText("Category")).toHaveValue("concert");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/search?category=concert",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("announces loading while the event search is pending", async () => {
    let resolveRequest:
      | ((response: ReturnType<typeof jsonResponse>) => void)
      | undefined;
    mockFetch.mockImplementationOnce(
      () =>
        new Promise<ReturnType<typeof jsonResponse>>((resolve) => {
          resolveRequest = resolve;
        })
    );
    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Finding events for you..."
    );
    resolveRequest?.(jsonResponse({ events: [event] }));
    expect(
      await screen.findByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
  });

  it("books the selected ticket quantity with the saved access token", async () => {
    storedValues.set("moment.accessToken", "test-access-token");
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            message: "Booking confirmed",
            booking: {
              id: "booking-1",
              eventId: event.id,
              tickets: 2,
              totalPrice: 151,
              status: "confirmed",
            },
          },
          true,
          201
        )
      );
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });
    fireEvent.change(screen.getByLabelText("Tickets"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /book tickets/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "2 tickets booked successfully"
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/events/event-1/book",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-access-token",
        }),
        body: JSON.stringify({ tickets: 2 }),
      })
    );
  });

  it("directs signed-out visitors to log in before booking", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    expect(
      await screen.findByRole("link", { name: /log in to book/i })
    ).toHaveAttribute("href", "/login");
  });

  it("submits all event filters as search query parameters", async () => {
    mockFetch.mockResolvedValue(jsonResponse({ events: [] }));
    render(<App />);

    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Live & loud" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Riverside Hall" },
    });
    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "concert" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2030-07-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2030-07-31" },
    });
    fireEvent.change(screen.getByLabelText("Minimum price"), {
      target: { value: "25" },
    });
    fireEvent.change(screen.getByLabelText("Maximum price"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: /search events/i }));

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(2));
    const requestUrl = new URL(mockFetch.mock.calls[1][0]);
    expect(requestUrl.pathname).toBe("/api/events/search");
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      name: "Live & loud",
      venue: "Riverside Hall",
      category: "concert",
      startDate: "2030-07-01",
      endDate: "2030-07-31",
      minPrice: "25",
      maxPrice: "100",
    });
  });

  it("shows an empty state when no events match", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(
      await screen.findByText(/no events match those filters/i)
    ).toBeInTheDocument();
  });

  it("shows API errors instead of hiding a failed event search", async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ message: "Invalid search filters" }, false, 400)
    );
    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid search filters"
    );
  });
});
