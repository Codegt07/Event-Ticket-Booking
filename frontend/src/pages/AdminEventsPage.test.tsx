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
const userToken = "header.eyJyb2xlIjoidXNlciJ9.signature";
const jsonResponse = (body: unknown, status = 200) => ({
  ok: status < 400,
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
  window.history.replaceState({}, "", "/admin/events");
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

describe("admin event management", () => {
  it("blocks non-admin users before making API requests", () => {
    storedValues.set("moment.accessToken", userToken);
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Admin access required." })
    ).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("keeps event creation off the event management page", async () => {
    storedValues.set("moment.accessToken", adminToken);
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    await screen.findByText("No upcoming events yet.");
    expect(
      screen.queryByRole("heading", { name: "Add an event" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create event" })
    ).not.toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("opens a prefilled edit modal and updates or deletes the event", async () => {
    storedValues.set("moment.accessToken", adminToken);
    const updatedEvent = { ...event, name: "Garden Sessions" };
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(
        jsonResponse({ message: "Event updated successfully", event: updatedEvent })
      )
      .mockResolvedValueOnce(
        jsonResponse({ message: "Event deleted successfully" })
      );
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Edit event details",
    });
    expect(within(dialog).getByLabelText("Event name")).toHaveValue(
      "Live in the Garden"
    );
    fireEvent.change(within(dialog).getByLabelText("Event name"), {
      target: { value: "Garden Sessions" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );
    await screen.findByRole("heading", { name: "Garden Sessions" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      screen.getByRole("group", { name: "Confirm deleting Garden Sessions" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Garden Sessions" })
      ).not.toBeInTheDocument();
    });
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/events/event-1",
      expect.objectContaining({
        method: "PUT",
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
      })
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      3,
      "http://localhost:5000/api/events/event-1",
      expect.objectContaining({
        method: "DELETE",
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
      })
    );
  });

  it("adds seats to an event and updates the available count", async () => {
    storedValues.set("moment.accessToken", adminToken);
    const updatedEvent = { ...event, availableSeats: 68 };
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ events: [event] }))
      .mockResolvedValueOnce(
        jsonResponse({ message: "Seats added successfully", event: updatedEvent })
      );
    render(<App />);

    await screen.findByRole("heading", { name: "Live in the Garden" });
    fireEvent.click(screen.getByRole("button", { name: "Add seats" }));
    fireEvent.change(screen.getByLabelText("Seats to add"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm add seats" }));

    expect(await screen.findByText("68 seats available")).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Seats added successfully."
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/events/event-1/add-seats",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
        body: JSON.stringify({ seats: 50 }),
      })
    );
  });
});
