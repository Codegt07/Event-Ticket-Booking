import { cleanup, render, screen, within } from "@testing-library/react";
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

const adminToken = "header.eyJyb2xlIjoiYWRtaW4ifQ.signature";
const jsonResponse = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
});
const events = [
  {
    id: "event-1",
    eventCode: "EVT-101",
    name: "Live in the Garden",
    venue: "Riverside Hall",
    category: "concert",
    startsAt: "2030-07-14T19:00:00.000Z",
    ticketPrice: 75.5,
    availableSeats: 18,
  },
  {
    id: "event-2",
    eventCode: "EVT-102",
    name: "Ideas After Dark",
    venue: "Forum Hall",
    category: "conference",
    startsAt: "2030-08-14T19:00:00.000Z",
    ticketPrice: 40,
    availableSeats: 12,
  },
];

beforeEach(() => {
  window.history.replaceState({}, "", "/admin");
  storedValues.clear();
  storedValues.set("moment.accessToken", adminToken);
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

describe("admin portal dashboard", () => {
  it("summarizes upcoming events and links to event management", async () => {
    mockFetch.mockResolvedValueOnce(jsonResponse({ events }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Dashboard." })
    ).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "Event summary" });
    expect(await within(summary).findByText("30", { selector: "p" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Admin navigation" })
    ).toHaveTextContent("Dashboard");
    expect(
      screen.getAllByRole("link", { name: "Manage events" })[0]
    ).toHaveAttribute("href", "/admin/events");
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:5000/api/events/mine",
      expect.objectContaining({
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    );
  });
});
