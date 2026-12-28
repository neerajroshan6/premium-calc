import { rupees } from "./money.js";
import type { GridTable, PerMilleTable } from "./rates.js";

// SYNTHETIC tables for examples and tests. Not filed with IRDAI; not usable for pricing.

export const SYNTHETIC_CREDIT_LIFE: PerMilleTable = {
  kind: "perMille",
  name: "synthetic-credit-life",
  minSumInsured: rupees(10_000),
  maxSumInsured: rupees(50_00_000),
  bands: [
    { minAge: 18, maxAge: 30, ratePerMille: 0.9 },
    { minAge: 31, maxAge: 40, ratePerMille: 1.4 },
    { minAge: 41, maxAge: 50, ratePerMille: 2.8 },
    { minAge: 51, maxAge: 60, ratePerMille: 5.6 },
    { minAge: 61, maxAge: 70, ratePerMille: 11.2 },
  ],
};

export const SYNTHETIC_GROUP_HEALTH: GridTable = {
  kind: "grid",
  name: "synthetic-group-health",
  sumInsuredOptions: [rupees(1_00_000), rupees(2_00_000), rupees(5_00_000)],
  bands: [
    { minAge: 0, maxAge: 17, premiums: [rupees(1_800), rupees(2_700), rupees(4_100)] },
    { minAge: 18, maxAge: 35, premiums: [rupees(2_400), rupees(3_600), rupees(5_500)] },
    { minAge: 36, maxAge: 45, premiums: [rupees(3_300), rupees(4_900), rupees(7_400)] },
    { minAge: 46, maxAge: 55, premiums: [rupees(5_200), rupees(7_800), rupees(11_600)] },
    { minAge: 56, maxAge: 65, premiums: [rupees(8_100), rupees(12_100), rupees(18_000)] },
  ],
};

/** Synthetic short-period scale: percent of premium retained by days in force. */
export const SYNTHETIC_SHORT_PERIOD_SCALE = [
  { upToDays: 30, retainPercent: 20 },
  { upToDays: 90, retainPercent: 40 },
  { upToDays: 180, retainPercent: 60 },
  { upToDays: 270, retainPercent: 80 },
];
