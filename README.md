# premium-calc

[![CI](https://github.com/neerajroshan6/premium-calc/actions/workflows/ci.yml/badge.svg)](https://github.com/neerajroshan6/premium-calc/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/premium-calc)](https://www.npmjs.com/package/premium-calc) [![license](https://img.shields.io/npm/l/premium-calc)](https://github.com/neerajroshan6/premium-calc/blob/main/LICENSE) [![node](https://img.shields.io/node/v/premium-calc)](https://www.npmjs.com/package/premium-calc) [![GitHub](https://img.shields.io/badge/GitHub-neerajroshan6%2Fpremium--calc-181717?logo=github)](https://github.com/neerajroshan6/premium-calc)

A pure-function engine for insurance premiums. It covers age-band rating, sum insured, loadings and discounts, GST, mid-term refunds and loan-linked (credit-life) cover. No I/O and no runtime dependencies.

```sh
npm install premium-calc
```

All amounts are **integer paise**. Use `rupees(1234.5)` to convert in and `toRupees()` to convert out. Every step rounds to the nearest paisa, so totals reconcile exactly.

The bundled `SYNTHETIC_*` tables are made up for examples and tests. They are not filed rates. Load your product's filed rate table at runtime.

## Quote

```ts
import { quotePremium, rupees, SYNTHETIC_GROUP_HEALTH } from "premium-calc";

const q = quotePremium({
  table: SYNTHETIC_GROUP_HEALTH,
  dob: "1996-01-01",
  startDate: "2026-01-01",
  sumInsured: rupees(2_00_000),
  loadings: [{ name: "occupation", percent: 10 }],
  discounts: [{ name: "group", percent: 5 }],
  gst: { ratePercent: 18, interState: false },
});
// q.base 360000, q.net 376200, q.cgst 33858, q.sgst 33858, q.gross 443916
```

The order is: base, then loadings on the base, then discounts on base plus loadings, then GST.

## Rate tables

| Kind | Premium | Typical use |
|---|---|---|
| `perMille` | sum insured x `ratePerMille` / 1000, by age band, optional min/max sum insured | term, credit life |
| `grid` | fixed premium per age band x offered sum insured | group health |

`validateRateTable` rejects overlapping or unsorted bands and grid rows that don't match the list of sum insured options. Age is computed on the start date, as `lastBirthday` (default) or `nearestBirthday`. A 29 Feb birthday rolls to 28 Feb in non-leap years.

## GST

`applyGst(net, { ratePercent, interState })` returns the CGST/SGST split within one state, or IGST across states. Any odd paisa goes to SGST. `extractGst(gross)` splits a GST-inclusive amount.

## Refunds

```ts
refundPremium({
  netPremium: rupees(3_650), gstPaid: rupees(657),
  startDate: "2026-01-01", endDate: "2027-01-01", cancelDate: "2026-04-11",
  method: { kind: "proRata" }, // or { kind: "shortPeriod", scale: [{ upToDays: 30, retainPercent: 20 }, ...] }
});
// { termDays: 365, daysUsed: 100, netRefund: 265000, gstRefund: 47700, totalRefund: 312700 }
```

`endDate` is exclusive. Cancelling on or before the start date refunds everything. Cancelling after the end date refunds nothing. Past the last short-period step, the insurer retains 100%. GST is refunded in the same proportion as the premium.

## Loan-linked cover

```ts
import { emi, amortizationSchedule, loanLinkedPremium, SYNTHETIC_CREDIT_LIFE } from "premium-calc";

const loan = { principal: rupees(1_00_000), annualRatePercent: 12, tenureMonths: 24 };
emi(loan); // reducing-balance EMI in paise
loanLinkedPremium({ loan, cover: "reducing", table: SYNTHETIC_CREDIT_LIFE, dob: "1996-01-01", startDate: "2026-01-01" });
```

- `level` cover insures the original principal every policy year.
- `reducing` cover insures the opening principal of each policy year.
- Each year is rated at the borrower's age in that year. A partial final year counts as a full year.
- The single premium is the undiscounted sum of the yearly premiums. Actuarial discounting and persistency assumptions are out of scope.

`reducingCoverAt(loan, month)` gives the cover in force for a given loan month.

## Errors

Invalid input throws `PremiumError` with a stable `code`: `INVALID_DATE`, `INVALID_AMOUNT`, `INVALID_RATE_TABLE`, `AGE_OUT_OF_RANGE`, `SUM_INSURED_OUT_OF_RANGE`, `SUM_INSURED_NOT_OFFERED`, `INVALID_PERIOD` or `UNSUPPORTED_TABLE`.

## Not covered

Family floater rating, multi-year policy discounts, stamp duty, free-look deductions and medical-cost recovery. Pricing must follow the product's IRDAI-filed rates. This engine applies whatever table you pass and does not check it against a filing.

## Releasing

Releases run from GitHub Actions with [changesets](https://github.com/changesets/changesets) and npm trusted publishing. Nobody publishes from a laptop, and there is no npm token in the repo.

1. With your change, run `npx changeset`, pick patch, minor or major, describe the change, and commit the generated file.
2. On push to `main`, the Release workflow opens or updates a "chore: version packages" PR with the version bump and CHANGELOG entry.
3. Merging that PR publishes to npm with provenance and creates a GitHub release.

## License

MIT
