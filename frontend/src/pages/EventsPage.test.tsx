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
  imageUrl: "https://images.example.test/garden.jpg",
};
const userToken = "header.eyJyb2xlIjoidXNlciJ9.signature";
const adminToken = "header.eyJyb2xlIjoiYWRtaW4ifQ.signature";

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
  it("shows a visual event banner before search and filters", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /find your next moment/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "A crowd at a live event" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Event name" })
    ).toBeInTheDocument();
  });

  it("loads and displays event details from the public search endpoint", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
    expect(screen.getByText("Riverside Hall")).toBeInTheDocument();
    expect(screen.getByText("₹75.50")).toBeInTheDocument();
    expect(screen.getByText("per ticket")).toBeInTheDocument();
    expect(
      screen
        .getByRole("article", { name: "Featured event: Live in the Garden" })
        .querySelector("img")
    ).toHaveAttribute(
      "src",
      event.imageUrl
    );
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/search",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("features the next event and keeps the remaining cards in a grid", async () => {
    const laterEvents = [
      event,
      {
        ...event,
        id: "event-2",
        name: "Ideas After Dark",
        category: "conference",
        imageUrl: undefined,
      },
      {
        ...event,
        id: "event-3",
        name: "The Weekend League",
        category: "sports",
        imageUrl: undefined,
      },
    ];
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: laterEvents }));
    render(<App />);

    expect(
      await screen.findByRole("article", {
        name: "Featured event: Live in the Garden",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "Event: Ideas After Dark" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "Event: The Weekend League" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "More moments ahead" })
    ).toBeInTheDocument();
  });

  it("applies a category passed from a landing-page link", async () => {
    window.history.replaceState({}, "", "/events?category=concert");
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    expect(await screen.findByRole("button", { name: /filters/i }))
      .toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    expect(await screen.findByLabelText("Category")).toHaveValue("concert");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/search?category=concert",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("opens and closes advanced filters in a dialog", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^filters$/i }));
    const dialog = await screen.findByRole("dialog", {
      name: "Refine your search",
    });
    expect(dialog).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    await screen.findByRole("dialog", { name: "Refine your search" });
    fireEvent.click(screen.getByRole("button", { name: "Close filters" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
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
    storedValues.set("moment.accessToken", userToken);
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
          Authorization: `Bearer ${userToken}`,
        }),
        body: JSON.stringify({ tickets: 2 }),
      })
    );
  });

  it("does not offer booking controls to organizer accounts", async () => {
    storedValues.set("moment.accessToken", adminToken);
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [event] }));
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });

    expect(
      screen.getByText("Organizer accounts can’t book tickets.")
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /book tickets/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Tickets")).not.toBeInTheDocument();
  });

  it("disables booking for events that have started or sold out", async () => {
    storedValues.set("moment.accessToken", userToken);
    mockFetch.mockResolvedValueOnce(
      jsonResponse({
        events: [
          { ...event, startsAt: new Date(Date.now() - 60_000).toISOString() },
          {
            ...event,
            id: "event-sold-out",
            name: "Sold Out Show",
            availableSeats: 0,
          },
        ],
      })
    );
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });

    expect(
      screen.getByRole("button", { name: "Event started" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Sold out" })
    ).toBeDisabled();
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
    fireEvent.click(screen.getByRole("button", { name: /^filters$/i }));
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
    fireEvent.change(screen.getByLabelText("Minimum price (INR)"), {
      target: { value: "25" },
    });
    fireEvent.change(screen.getByLabelText("Maximum price (INR)"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));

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
