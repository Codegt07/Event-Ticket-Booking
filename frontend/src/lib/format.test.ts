import { describe, expect, it } from "vitest";
import { formatTicketPrice } from "./format";

describe("formatTicketPrice", () => {
  it("formats ticket prices in rupees with two decimal places", () => {
    expect(formatTicketPrice(75.5)).toBe("₹75.50");
  });

  it("uses Indian digit grouping for larger amounts", () => {
    expect(formatTicketPrice(123456.78)).toBe("₹1,23,456.78");
  });
});
