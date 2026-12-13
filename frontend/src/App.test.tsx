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

    const categoryLinks = within(
      screen.getByRole("group", { name: "Event categories" })
    );
    expect(
      categoryLinks.getByRole("link", { name: /live music/i }).querySelector("img")
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("A moving gallery of event moments")
    ).toBeInTheDocument();
    const categoryImage = categoryLinks
      .getByRole("link", { name: /live music/i })
      .querySelector("img");
    const laneImage = screen
      .getByLabelText("A moving gallery of event moments")
      .querySelector("img");
    expect(categoryImage?.getAttribute("src")).not.toBe(
      laneImage?.getAttribute("src")
    );
  });
});
