import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

const localStorageMock = {
  getItem: () => null,
};

describe("premium red and white landing page", () => {
  it("introduces Moment and offers event discovery and account actions", () => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: localStorageMock,
    });
    render(<App />);

    expect(
      within(screen.getByRole("banner")).getByRole("link", {
        name: /moment home/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /make room for something unforgettable/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /explore events/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /create account/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /neon hours: live/i })
    ).toHaveAttribute("href", "/events?category=concert");
    expect(
      screen.getByRole("link", { name: /a midsummer room/i })
    ).toHaveAttribute("href", "/events?category=theatre");
    expect(document.querySelectorAll("main img")).toHaveLength(3);
  });
});
