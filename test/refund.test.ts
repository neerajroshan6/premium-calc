import { describe, expect, it } from "vitest";
import { refundPremium, rupees, SYNTHETIC_SHORT_PERIOD_SCALE } from "../src/index.js";

const base = { netPremium: rupees(3_650), gstPaid: rupees(657), startDate: "2026-01-01", endDate: "2027-01-01" };

describe("refundPremium", () => {
  it("refunds unexpired days pro-rata, GST in proportion", () => {
    const r = refundPremium({ ...base, cancelDate: "2026-04-11" });
    expect(r).toMatchObject({ termDays: 365, daysUsed: 100, netRefund: rupees(2_650), gstRefund: rupees(477) });
    expect(r.totalRefund).toBe(rupees(3_127));
  });
  it("applies a short-period scale", () => {
    const r = refundPremium({ ...base, cancelDate: "2026-04-11", method: { kind: "shortPeriod", scale: SYNTHETIC_SHORT_PERIOD_SCALE } });
    expect(r.retainPercent).toBe(60);
    expect(r.netRefund).toBe(rupees(1_460));
  });
  it("retains everything beyond the last scale step", () => {
    const r = refundPremium({ ...base, cancelDate: "2026-12-01", method: { kind: "shortPeriod", scale: SYNTHETIC_SHORT_PERIOD_SCALE } });
    expect(r.totalRefund).toBe(0);
  });
  it("refunds in full before start and nothing after end", () => {
    expect(refundPremium({ ...base, cancelDate: "2025-12-15" }).totalRefund).toBe(rupees(4_307));
    expect(refundPremium({ ...base, cancelDate: "2027-03-01" }).totalRefund).toBe(0);
  });
  it("rejects a non-positive term", () => {
    expect(() => refundPremium({ ...base, endDate: "2026-01-01", cancelDate: "2026-01-01" })).toThrowError(expect.objectContaining({ code: "INVALID_PERIOD" }));
  });
});
