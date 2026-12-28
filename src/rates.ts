import { PremiumError } from "./errors.js";
import { assertPaise, roundPaise, type Paise } from "./money.js";

export interface AgeBand {
  minAge: number;
  maxAge: number;
}

/** Premium = sum insured x rate / 1000. Typical for term and credit-life cover. */
export interface PerMilleTable {
  kind: "perMille";
  name: string;
  minSumInsured?: Paise;
  maxSumInsured?: Paise;
  bands: (AgeBand & { ratePerMille: number })[];
}

/** Fixed premium per age band and offered sum insured. Typical for health cover. */
export interface GridTable {
  kind: "grid";
  name: string;
  sumInsuredOptions: Paise[];
  /** `premiums[i]` is the premium for `sumInsuredOptions[i]`. */
  bands: (AgeBand & { premiums: Paise[] })[];
}

export type RateTable = PerMilleTable | GridTable;

const invalid = (table: RateTable, why: string) => new PremiumError("INVALID_RATE_TABLE", `${table.name}: ${why}`);

/** Throws when bands overlap, are unsorted, or grid rows do not match the sum insured options. */
export function validateRateTable(table: RateTable): void {
  if (table.bands.length === 0) throw invalid(table, "no age bands");
  table.bands.forEach((band, i) => {
    if (!Number.isInteger(band.minAge) || !Number.isInteger(band.maxAge) || band.minAge > band.maxAge || band.minAge < 0) {
      throw invalid(table, `band ${i} has an invalid age range`);
    }
    const prev = table.bands[i - 1];
    if (prev && band.minAge <= prev.maxAge) throw invalid(table, `band ${i} overlaps or is out of order`);
  });
  if (table.kind === "perMille") {
    for (const band of table.bands) {
      if (!(band.ratePerMille >= 0) || !Number.isFinite(band.ratePerMille)) throw invalid(table, "rates must be finite and non-negative");
    }
    return;
  }
  if (table.sumInsuredOptions.length === 0) throw invalid(table, "no sum insured options");
  table.sumInsuredOptions.forEach((si) => assertPaise(si, `${table.name} sum insured option`, { allowZero: false }));
  for (const band of table.bands) {
    if (band.premiums.length !== table.sumInsuredOptions.length) throw invalid(table, "grid row length does not match sum insured options");
    band.premiums.forEach((p) => assertPaise(p, `${table.name} premium`));
  }
}

export function findBand<B extends AgeBand>(bands: B[], age: number, tableName: string): B {
  const band = bands.find((b) => age >= b.minAge && age <= b.maxAge);
  if (!band) throw new PremiumError("AGE_OUT_OF_RANGE", `${tableName}: no band for age ${age}`);
  return band;
}

/** Base (pre-loading, pre-tax) premium for one life. */
export function basePremium(table: RateTable, age: number, sumInsured: Paise): Paise {
  assertPaise(sumInsured, "sumInsured", { allowZero: false });
  if (table.kind === "perMille") {
    if ((table.minSumInsured !== undefined && sumInsured < table.minSumInsured) ||
        (table.maxSumInsured !== undefined && sumInsured > table.maxSumInsured)) {
      throw new PremiumError("SUM_INSURED_OUT_OF_RANGE", `${table.name}: sum insured outside the allowed range`);
    }
    return roundPaise((sumInsured * findBand(table.bands, age, table.name).ratePerMille) / 1000);
  }
  const idx = table.sumInsuredOptions.indexOf(sumInsured);
  if (idx < 0) throw new PremiumError("SUM_INSURED_NOT_OFFERED", `${table.name}: sum insured is not an offered option`);
  return findBand(table.bands, age, table.name).premiums[idx]!;
}
