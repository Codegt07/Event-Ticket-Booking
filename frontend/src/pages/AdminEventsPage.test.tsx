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

  it("creates an event and sends the admin token", async () => {
    storedValues.set("moment.accessToken", adminToken);
    const createdEvent = { ...event, id: "event-2" };
    mockFetch
      .mockResolvedValueOnce(jsonResponse({ events: [] }))
      .mockResolvedValueOnce(
        jsonResponse({ message: "Event created successfully", event: createdEvent }, 201)
      );
    render(<App />);

    await screen.findByText("No upcoming events yet.");
    fireEvent.change(screen.getByLabelText("Event code"), {
      target: { value: "EVT-102" },
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Live in the Garden" },
    });
    fireEvent.change(screen.getByLabelText("Venue"), {
      target: { value: "Riverside Hall" },
    });
    fireEvent.change(screen.getByLabelText("Image URL (optional)"), {
      target: { value: "https://images.example.test/garden.jpg" },
    });
    fireEvent.change(screen.getByLabelText("Start date and time"), {
      target: { value: "2030-07-14T19:00" },
    });
    fireEvent.change(screen.getByLabelText("Ticket price (INR)"), {
      target: { value: "75.50" },
    });
    fireEvent.change(screen.getByLabelText("Available seats"), {
      target: { value: "18" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create event" }));

    expect(
      await screen.findByRole("heading", { name: "Live in the Garden" })
    ).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Event created successfully."
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/events",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: `Bearer ${adminToken}`,
        }),
        body: expect.stringContaining('"imageUrl":"https://images.example.test/garden.jpg"'),
      })
    );
  });

  it("updates and deletes an event with confirmation", async () => {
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
    const eventForm = screen.getByLabelText("Event code").closest("form");
    if (!eventForm) {
      throw new Error("Event form not found.");
    }
    const scrollIntoView = vi.fn();
    Object.defineProperty(eventForm, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    fireEvent.change(screen.getByLabelText("Event name"), {
      target: { value: "Garden Sessions" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("heading", { name: "Garden Sessions" });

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
