import { PremiumError } from "./errors.js";
import { daysBetween, type IsoDate } from "./dates.js";
import { assertPaise, roundPaise, type Paise } from "./money.js";

/** Insurer retains `retainPercent` of the premium when cancelled within `upToDays` of start. */
export interface ShortPeriodStep {
  upToDays: number;
  retainPercent: number;
}

export type RefundMethod = { kind: "proRata" } | { kind: "shortPeriod"; scale: ShortPeriodStep[] };

export interface RefundInput {
  netPremium: Paise;
  /** GST collected; refunded in the same proportion as the net premium. */
  gstPaid?: Paise;
  startDate: IsoDate;
  /** Exclusive end: cover runs from startDate up to, not including, endDate. */
  endDate: IsoDate;
  cancelDate: IsoDate;
  method?: RefundMethod;
}

export interface RefundBreakdown {
  termDays: number;
  daysUsed: number;
  retainPercent: number;
  netRefund: Paise;
  gstRefund: Paise;
  totalRefund: Paise;
}

function retainedPercent(method: RefundMethod, daysUsed: number, termDays: number): number {
  if (method.kind === "proRata") return (daysUsed / termDays) * 100;
  const step = [...method.scale].sort((a, b) => a.upToDays - b.upToDays).find((s) => daysUsed <= s.upToDays);
  return step ? step.retainPercent : 100;
}

/** Refund on mid-term cancellation, by daily pro-rata or a short-period scale. */
export function refundPremium(input: RefundInput): RefundBreakdown {
  const { netPremium, gstPaid = 0, method = { kind: "proRata" } } = input;
  assertPaise(netPremium, "netPremium");
  assertPaise(gstPaid, "gstPaid");
  const termDays = daysBetween(input.startDate, input.endDate);
  if (termDays <= 0) throw new PremiumError("INVALID_PERIOD", "endDate must be after startDate");
  const daysUsed = Math.min(termDays, Math.max(0, daysBetween(input.startDate, input.cancelDate)));
  const retainPercent = Math.min(100, Math.max(0, retainedPercent(method, daysUsed, termDays)));
  const refundShare = (100 - retainPercent) / 100;
  const netRefund = roundPaise(netPremium * refundShare);
  const gstRefund = roundPaise(gstPaid * refundShare);
  return { termDays, daysUsed, retainPercent, netRefund, gstRefund, totalRefund: netRefund + gstRefund };
}
