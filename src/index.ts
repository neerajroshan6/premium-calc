export { PremiumError, type PremiumErrorCode } from "./errors.js";
export { rupees, toRupees, roundPaise, percentOf, type Paise } from "./money.js";
export { ageOn, addYears, daysBetween, type AgeBasis, type IsoDate } from "./dates.js";
export { basePremium, validateRateTable, type RateTable, type PerMilleTable, type GridTable, type AgeBand } from "./rates.js";
export { applyGst, extractGst, type GstOptions, type GstBreakdown } from "./gst.js";
export { quotePremium, type QuoteInput, type QuoteBreakdown, type Adjustment } from "./quote.js";
export { refundPremium, type RefundInput, type RefundBreakdown, type RefundMethod, type ShortPeriodStep } from "./refund.js";
export {
  emi, amortizationSchedule, loanLinkedPremium, reducingCoverAt,
  type Loan, type ScheduleRow, type LoanCoverType, type LoanLinkedInput, type LoanLinkedPremium, type LoanLinkedYear,
} from "./loan.js";
export { SYNTHETIC_CREDIT_LIFE, SYNTHETIC_GROUP_HEALTH, SYNTHETIC_SHORT_PERIOD_SCALE } from "./samples.js";
