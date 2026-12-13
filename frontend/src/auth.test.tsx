import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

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

beforeEach(() => {
  window.history.replaceState({}, "", "/login");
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

describe("authentication screens", () => {
  it("submits login credentials, stores the token, and signs the user in", async () => {
    mockFetch
      .mockResolvedValueOnce(
        jsonResponse({
          message: "Login successful",
          token: "header.eyJyb2xlIjoidXNlciJ9.signature",
          user: {
            id: "user-1",
            name: "Riley Hart",
            email: "riley@example.com",
            role: "user",
          },
        })
      )
      .mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(
      screen.getByRole("complementary", {
        name: "A good night starts with a moment",
      })
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "riley@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^log in$/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/login$/),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            email: "riley@example.com",
            password: "Password123",
          }),
        })
      );
    });
    expect(window.localStorage.getItem("moment.accessToken")).toBe(
      "header.eyJyb2xlIjoidXNlciJ9.signature"
    );
    expect(
      await screen.findByRole("heading", { name: /find your next moment/i })
    ).toBeInTheDocument();
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      "http://localhost:5000/api/events/search",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("redirects an admin to the admin dashboard after login", async () => {
    mockFetch
      .mockResolvedValueOnce(
        jsonResponse({
          message: "Login successful",
          token: "header.eyJyb2xlIjoiYWRtaW4ifQ.signature",
          user: {
            id: "admin-1",
            name: "Riley Hart",
            email: "riley@example.com",
            role: "admin",
          },
        })
      )
      .mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "riley@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^log in$/i }));

    expect(
      await screen.findByRole("heading", { name: "Dashboard." })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("moment.accessToken")).toBe(
      "header.eyJyb2xlIjoiYWRtaW4ifQ.signature"
    );
    await waitFor(() =>
      expect(mockFetch).toHaveBeenNthCalledWith(
        2,
        "http://localhost:5000/api/events/mine",
        expect.objectContaining({
          headers: {
            Authorization: "Bearer header.eyJyb2xlIjoiYWRtaW4ifQ.signature",
          },
          signal: expect.any(AbortSignal),
        })
      )
    );
  });

  it("redirects an already signed-in admin away from login", async () => {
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
      screen.queryByRole("heading", { name: "Welcome back." })
    ).not.toBeInTheDocument();
  });

  it("shows a clear login error when credentials are rejected", async () => {
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ message: "Invalid email or password" }, false, 401)
    );
    render(<App />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "riley@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^log in$/i }));

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Invalid email or password");
    expect(window.localStorage.getItem("moment.accessToken")).toBeNull();
  });

  it("logs out and clears the saved access token", async () => {
    window.history.replaceState({}, "", "/events");
    storedValues.set(
      "moment.accessToken",
      "header.eyJyb2xlIjoidXNlciJ9.signature"
    );
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: "Log out" }));

    await waitFor(() => {
      expect(window.location.pathname).toBe("/");
    });
    expect(window.localStorage.getItem("moment.accessToken")).toBeNull();
  });

  it("registers a customer, signs them in, and opens event discovery", async () => {
    window.history.replaceState({}, "", "/register");
    mockFetch
      .mockResolvedValueOnce(
        jsonResponse(
          {
            message: "User registered successfully",
            token: "header.eyJyb2xlIjoidXNlciJ9.signature",
            user: {
              id: "user-2",
              name: "Sam Lee",
              email: "sam@example.com",
              role: "user",
            },
          },
          true,
          201
        )
      )
      .mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Sam Lee" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "sam@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /create account/i })
    );

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/register$/),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            name: "Sam Lee",
            email: "sam@example.com",
            password: "Password123",
            role: "user",
          }),
        })
      );
    });
    expect(
      await screen.findByRole("heading", { name: /find your next moment/i })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("moment.accessToken")).toBe(
      "header.eyJyb2xlIjoidXNlciJ9.signature"
    );
  });

  it("redirects an already signed-in customer away from registration", async () => {
    window.history.replaceState({}, "", "/register");
    storedValues.set(
      "moment.accessToken",
      "header.eyJyb2xlIjoidXNlciJ9.signature"
    );
    mockFetch.mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: /find your next moment/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Create your account." })
    ).not.toBeInTheDocument();
  });

  it("submits the selected event organizer role", async () => {
    window.history.replaceState({}, "", "/register");
    mockFetch
      .mockResolvedValueOnce(
        jsonResponse(
          {
            message: "User registered successfully",
            token: "header.eyJyb2xlIjoiYWRtaW4ifQ.signature",
            user: {
              id: "organizer-1",
              name: "Sam Lee",
              email: "sam@example.com",
              role: "admin",
            },
          },
          true,
          201
        )
      )
      .mockResolvedValueOnce(jsonResponse({ events: [] }));
    render(<App />);

    fireEvent.change(screen.getByLabelText(/account type/i), {
      target: { value: "admin" },
    });
    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Sam Lee" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "sam@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/register$/),
        expect.objectContaining({
          body: JSON.stringify({
            name: "Sam Lee",
            email: "sam@example.com",
            password: "Password123",
            role: "admin",
          }),
        })
      );
    });
    expect(
      await screen.findByRole("heading", { name: "Dashboard." })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem("moment.accessToken")).toBe(
      "header.eyJyb2xlIjoiYWRtaW4ifQ.signature"
    );
  });

  it("shows registration validation errors from the API", async () => {
    window.history.replaceState({}, "", "/register");
    mockFetch.mockResolvedValueOnce(
      jsonResponse({ message: "Email is already registered" }, false, 409)
    );
    render(<App />);

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: "Sam Lee" },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "sam@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "Password123" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /create account/i })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Email is already registered");
  });
});
