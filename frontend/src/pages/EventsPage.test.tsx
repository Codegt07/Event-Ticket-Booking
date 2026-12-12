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
  vi.stubGlobal("fetch", mockFetch);
  mockFetch.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
