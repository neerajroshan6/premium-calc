import { describe, expect, it } from "vitest";
import { addYears, ageOn, daysBetween, PremiumError } from "../src/index.js";

describe("dates", () => {
  it("computes age last birthday around the birthday", () => {
    expect(ageOn("1996-06-15", "2026-06-14")).toBe(29);
    expect(ageOn("1996-06-15", "2026-06-15")).toBe(30);
  });
  it("computes age nearest birthday", () => {
    expect(ageOn("1996-01-01", "2026-06-01", "nearestBirthday")).toBe(30);
    expect(ageOn("1996-01-01", "2026-08-01", "nearestBirthday")).toBe(31);
  });
  it("handles 29 Feb birthdays", () => {
    expect(addYears("2000-02-29", 1)).toBe("2001-02-28");
    expect(ageOn("2000-02-29", "2027-02-28")).toBe(27);
    expect(ageOn("2000-02-29", "2027-02-27")).toBe(26);
  });
  it("counts days across a leap year", () => {
    expect(daysBetween("2028-01-01", "2029-01-01")).toBe(366);
  });
  it("rejects bad dates", () => {
    expect(() => ageOn("2026-02-30", "2026-03-01")).toThrow(PremiumError);
    expect(() => ageOn("26-01-01", "2026-03-01")).toThrow(PremiumError);
    expect(() => ageOn("2030-01-01", "2026-03-01")).toThrow(/after/);
  });
});
