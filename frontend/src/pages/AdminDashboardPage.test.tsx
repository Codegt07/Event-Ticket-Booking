import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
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

  it("opens the add-event modal only when requested and creates an event", async () => {
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ events: [] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            message: "Event created successfully",
            event: {
              ...events[0],
              id: "event-3",
              eventCode: "EVT-103",
              name: "After Hours",
            },
          }
        )
      );
    render(<App />);

    await screen.findByRole("heading", { name: "Dashboard." });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /add event/i }));

    const dialog = await screen.findByRole("dialog", { name: /add an event/i });
    fireEvent.change(within(dialog).getByLabelText("Event code"), {
      target: { value: "EVT-103" },
    });
    fireEvent.change(within(dialog).getByLabelText("Event name"), {
      target: { value: "After Hours" },
    });
    fireEvent.change(within(dialog).getByLabelText("Venue"), {
      target: { value: "The Lantern Room" },
    });
    fireEvent.change(within(dialog).getByLabelText("Start date and time"), {
      target: { value: "2030-07-14T19:00" },
    });
    fireEvent.change(within(dialog).getByLabelText("Ticket price (INR)"), {
      target: { value: "45" },
    });
    fireEvent.change(within(dialog).getByLabelText("Available seats"), {
      target: { value: "60" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /create event/i })
    );

    expect(
      await screen.findByRole("heading", { name: "After Hours" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(mockFetch).toHaveBeenNthCalledWith(
        2,
        "http://localhost:5000/api/events",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: `Bearer ${adminToken}`,
          }),
          body: expect.stringContaining('"eventCode":"EVT-103"'),
        })
      )
    );
  });
});
