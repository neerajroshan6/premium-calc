import { describe, expect, it } from "vitest";
import {
  amortizationSchedule, emi, loanLinkedPremium, reducingCoverAt, rupees, PremiumError,
  SYNTHETIC_CREDIT_LIFE, SYNTHETIC_GROUP_HEALTH,
} from "../src/index.js";

const loan = { principal: rupees(1_00_000), annualRatePercent: 12, tenureMonths: 12 };

describe("emi", () => {
  it("matches the standard reducing-balance formula", () => {
    expect(emi(loan)).toBe(888488);
  });
  it("handles zero interest", () => {
    expect(emi({ ...loan, annualRatePercent: 0 })).toBe(rupees(8_333.33));
  });
  it("rejects bad tenure", () => {
    expect(() => emi({ ...loan, tenureMonths: 0 })).toThrow(PremiumError);
  });
});

describe("amortizationSchedule", () => {
  it("closes at zero and principal sums to the loan", () => {
    const rows = amortizationSchedule(loan);
    expect(rows).toHaveLength(12);
    expect(rows[rows.length - 1]!.closing).toBe(0);
    expect(rows.reduce((s, r) => s + r.principal, 0)).toBe(loan.principal);
    expect(rows[0]).toMatchObject({ opening: rupees(1_00_000), interest: rupees(1_000), principal: rupees(7_884.88) });
  });
});

describe("loanLinkedPremium", () => {
  const twoYear = { ...loan, tenureMonths: 24 };
  const common = { loan: twoYear, table: SYNTHETIC_CREDIT_LIFE, dob: "1996-01-01", startDate: "2026-01-01" };

  it("prices level cover at the original principal each year, rated by age", () => {
    const r = loanLinkedPremium({ ...common, cover: "level" });
    expect(r.years.map((y) => [y.age, y.premium])).toEqual([[30, rupees(90)], [31, rupees(140)]]);
    expect(r.net).toBe(rupees(230));
  });
  it("prices reducing cover on the opening balance of each year", () => {
    const r = loanLinkedPremium({ ...common, cover: "reducing" });
    const yearTwoSi = amortizationSchedule(twoYear)[12]!.opening;
    expect(r.years[1]!.sumInsured).toBe(yearTwoSi);
    expect(r.years[1]!.premium).toBe(Math.round((yearTwoSi * 1.4) / 1000));
    expect(r.net).toBeLessThan(rupees(230));
  });
  it("covers a partial final year", () => {
    expect(loanLinkedPremium({ ...common, loan: { ...loan, tenureMonths: 18 }, cover: "level" }).years).toHaveLength(2);
  });
  it("rejects grid tables", () => {
    expect(() => loanLinkedPremium({ ...common, table: SYNTHETIC_GROUP_HEALTH, cover: "level" })).toThrowError(expect.objectContaining({ code: "UNSUPPORTED_TABLE" }));
  });
  it("reports reducing cover for a month", () => {
    expect(reducingCoverAt(loan, 1)).toBe(loan.principal);
    expect(() => reducingCoverAt(loan, 13)).toThrow(PremiumError);
  });
});
