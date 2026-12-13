import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

const booking = {
  id: "booking-1",
  userId: "user-1",
  eventId: "event-1",
  tickets: 2,
  totalPrice: 151,
  bookedAt: "2026-12-10T12:00:00.000Z",
  status: "confirmed",
  event: {
    id: "event-1",
    eventCode: "EVT-101",
    name: "Live in the Garden",
    venue: "Riverside Hall",
    imageUrl: "https://images.example.test/garden.jpg",
    category: "concert",
    startsAt: "2030-07-14T19:00:00.000Z",
  },
};

beforeEach(() => {
  window.history.replaceState({}, "", "/bookings");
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

describe("my bookings", () => {
  it("loads the signed-in user's bookings with the access token", async () => {
    storedValues.set("moment.accessToken", "test-access-token");
    mockFetch.mockResolvedValueOnce(jsonResponse({ bookings: [booking] }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
    expect(screen.getByText("Riverside Hall")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Live in the Garden" })).toHaveAttribute(
      "src",
      "https://images.example.test/garden.jpg"
    );
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("₹151.00")).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/bookings/me",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-access-token",
        }),
      })
    );
  });

  it("cancels a future booking and updates its status", async () => {
    storedValues.set("moment.accessToken", "test-access-token");
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ bookings: [booking] }))
      .mockResolvedValueOnce(
        jsonResponse({
          message: "Booking cancelled",
          booking: { id: booking.id, status: "cancelled" },
        })
      );
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });
    fireEvent.click(screen.getByRole("button", { name: /cancel booking/i }));

    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/bookings/booking-1/cancel",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-access-token",
        }),
        body: JSON.stringify({}),
      })
    );
  });

  it("shows a sign-in prompt without requesting private bookings", () => {
    render(<App />);

    expect(
      screen.getByRole("link", { name: /log in to view your bookings/i })
    ).toHaveAttribute("href", "/login");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("redirects admins away from bookings and hides the bookings navigation", async () => {
    storedValues.set(
      "moment.accessToken",
      "header.eyJyb2xlIjoiYWRtaW4ifQ.signature"
    );
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Dashboard." })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "My bookings" })
    ).not.toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/mine",
      expect.any(Object)
    );
    expect(mockFetch).not.toHaveBeenCalledWith(
      "http://localhost:5000/api/bookings/me",
      expect.any(Object)
    );
  });

  it("shows an empty state when the user has no bookings", async () => {
    storedValues.set("moment.accessToken", "test-access-token");
    mockFetch.mockResolvedValueOnce(jsonResponse({ bookings: [] }));
    render(<App />);

    expect(
      await screen.findByText(/you haven't booked anything yet/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /explore events/i })
    ).toHaveAttribute("href", "/events");
  });

  it("shows API errors when bookings cannot be loaded", async () => {
    storedValues.set("moment.accessToken", "test-access-token");
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ message: "Authentication required" }, false, 401)
    );
    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Authentication required"
    );
  });
});
