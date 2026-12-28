import { describe, expect, it } from "vitest";
import {
  applyGst, basePremium, extractGst, PremiumError, quotePremium, rupees, validateRateTable,
  SYNTHETIC_CREDIT_LIFE, SYNTHETIC_GROUP_HEALTH, type PerMilleTable,
} from "../src/index.js";

describe("basePremium", () => {
  it("prices per mille", () => {
    expect(basePremium(SYNTHETIC_CREDIT_LIFE, 35, rupees(5_00_000))).toBe(rupees(700));
  });
  it("prices from a grid", () => {
    expect(basePremium(SYNTHETIC_GROUP_HEALTH, 30, rupees(2_00_000))).toBe(rupees(3_600));
  });
  it("rejects ages and sums insured outside the table", () => {
    expect(() => basePremium(SYNTHETIC_CREDIT_LIFE, 71, rupees(1_00_000))).toThrowError(expect.objectContaining({ code: "AGE_OUT_OF_RANGE" }));
    expect(() => basePremium(SYNTHETIC_CREDIT_LIFE, 30, rupees(60_00_000))).toThrowError(expect.objectContaining({ code: "SUM_INSURED_OUT_OF_RANGE" }));
    expect(() => basePremium(SYNTHETIC_GROUP_HEALTH, 30, rupees(3_00_000))).toThrowError(expect.objectContaining({ code: "SUM_INSURED_NOT_OFFERED" }));
    expect(() => basePremium(SYNTHETIC_CREDIT_LIFE, 30, 0)).toThrow(PremiumError);
  });
});

describe("validateRateTable", () => {
  it("accepts the synthetic tables", () => {
    expect(() => validateRateTable(SYNTHETIC_CREDIT_LIFE)).not.toThrow();
    expect(() => validateRateTable(SYNTHETIC_GROUP_HEALTH)).not.toThrow();
  });
  it("rejects overlapping bands and ragged grids", () => {
    const overlap: PerMilleTable = { kind: "perMille", name: "t", bands: [{ minAge: 18, maxAge: 30, ratePerMille: 1 }, { minAge: 30, maxAge: 40, ratePerMille: 2 }] };
    expect(() => validateRateTable(overlap)).toThrow(/overlaps/);
    expect(() => validateRateTable({ ...SYNTHETIC_GROUP_HEALTH, bands: [{ minAge: 0, maxAge: 10, premiums: [100] }] })).toThrow(/row length/);
  });
});

describe("GST", () => {
  it("splits CGST/SGST intra-state", () => {
    expect(applyGst(rupees(1_000))).toEqual({ net: 100000, cgst: 9000, sgst: 9000, igst: 0, gst: 18000, gross: 118000 });
  });
  it("puts the odd paisa on SGST", () => {
    const r = applyGst(1001);
    expect(r.gst).toBe(180);
    expect(applyGst(1003)).toMatchObject({ gst: 181, cgst: 90, sgst: 91 });
  });
  it("uses IGST inter-state", () => {
    expect(applyGst(rupees(1_000), { interState: true })).toMatchObject({ igst: 18000, cgst: 0, sgst: 0 });
  });
  it("extracts GST from an inclusive amount", () => {
    expect(extractGst(rupees(1_180))).toMatchObject({ net: rupees(1_000), gst: rupees(180) });
  });
});

describe("quotePremium", () => {
  it("applies loadings, discounts and GST in order", () => {
    const q = quotePremium({
      table: SYNTHETIC_GROUP_HEALTH, dob: "1996-01-01", startDate: "2026-01-01", sumInsured: rupees(2_00_000),
      loadings: [{ name: "occupation", percent: 10 }], discounts: [{ name: "group", percent: 5 }],
    });
    expect(q.age).toBe(30);
    expect(q.base).toBe(rupees(3_600));
    expect(q.loadings[0]!.amount).toBe(rupees(360));
    expect(q.discounts[0]!.amount).toBe(rupees(198));
    expect(q.net).toBe(rupees(3_762));
    expect(q).toMatchObject({ cgst: 33858, sgst: 33858, gross: 443916 });
  });
});
