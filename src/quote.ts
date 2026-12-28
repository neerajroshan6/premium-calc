import { ageOn, type AgeBasis, type IsoDate } from "./dates.js";
import { applyGst, type GstBreakdown, type GstOptions } from "./gst.js";
import { percentOf, type Paise } from "./money.js";
import { basePremium, validateRateTable, type RateTable } from "./rates.js";

export interface Adjustment {
  name: string;
  percent: number;
}

export interface QuoteInput {
  table: RateTable;
  dob: IsoDate;
  /** Policy start date; age is computed on this date. */
  startDate: IsoDate;
  sumInsured: Paise;
  ageBasis?: AgeBasis;
  /** Percent loadings on the base premium, e.g. occupation or health loading. */
  loadings?: Adjustment[];
  /** Percent discounts on base plus loadings, e.g. group-size discount. */
  discounts?: Adjustment[];
  gst?: GstOptions;
}

export interface QuoteBreakdown extends GstBreakdown {
  age: number;
  base: Paise;
  loadings: (Adjustment & { amount: Paise })[];
  discounts: (Adjustment & { amount: Paise })[];
}

/** Single-life quote: base -> loadings -> discounts -> GST. */
export function quotePremium(input: QuoteInput): QuoteBreakdown {
  validateRateTable(input.table);
  const age = ageOn(input.dob, input.startDate, input.ageBasis);
  const base = basePremium(input.table, age, input.sumInsured);
  const loadings = (input.loadings ?? []).map((l) => ({ ...l, amount: percentOf(base, l.percent) }));
  const loaded = base + loadings.reduce((s, l) => s + l.amount, 0);
  const discounts = (input.discounts ?? []).map((d) => ({ ...d, amount: percentOf(loaded, d.percent) }));
  const net = Math.max(0, loaded - discounts.reduce((s, d) => s + d.amount, 0));
  return { age, base, loadings, discounts, ...applyGst(net, input.gst) };
}
