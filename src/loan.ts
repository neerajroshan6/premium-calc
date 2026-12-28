import { PremiumError } from "./errors.js";
import { ageOn, type AgeBasis, type IsoDate } from "./dates.js";
import { assertPaise, roundPaise, type Paise } from "./money.js";
import { basePremium, validateRateTable, type RateTable } from "./rates.js";

export interface Loan {
  principal: Paise;
  /** Nominal annual interest rate in percent, compounded monthly. */
  annualRatePercent: number;
  tenureMonths: number;
}

export interface ScheduleRow {
  month: number;
  opening: Paise;
  emi: Paise;
  interest: Paise;
  principal: Paise;
  closing: Paise;
}

function assertLoan(loan: Loan): void {
  assertPaise(loan.principal, "principal", { allowZero: false });
  if (!Number.isInteger(loan.tenureMonths) || loan.tenureMonths <= 0) throw new PremiumError("INVALID_PERIOD", "tenureMonths must be a positive integer");
  if (!(loan.annualRatePercent >= 0) || !Number.isFinite(loan.annualRatePercent)) throw new PremiumError("INVALID_AMOUNT", "annualRatePercent must be non-negative");
}

/** Monthly EMI on a reducing-balance loan, rounded to the nearest paisa. */
export function emi(loan: Loan): Paise {
  assertLoan(loan);
  const r = loan.annualRatePercent / 1200;
  if (r === 0) return roundPaise(loan.principal / loan.tenureMonths);
  const f = (1 + r) ** loan.tenureMonths;
  return roundPaise((loan.principal * r * f) / (f - 1));
}

/** Month-by-month amortization. The final EMI absorbs rounding so the loan closes at zero. */
export function amortizationSchedule(loan: Loan): ScheduleRow[] {
  const installment = emi(loan);
  const r = loan.annualRatePercent / 1200;
  const rows: ScheduleRow[] = [];
  let opening = loan.principal;
  for (let month = 1; month <= loan.tenureMonths; month++) {
    const interest = roundPaise(opening * r);
    const last = month === loan.tenureMonths;
    const principal = last ? opening : Math.min(opening, installment - interest);
    const closing = opening - principal;
    rows.push({ month, opening, emi: principal + interest, interest, principal, closing });
    opening = closing;
  }
  return rows;
}

export type LoanCoverType = "level" | "reducing";

export interface LoanLinkedInput {
  loan: Loan;
  cover: LoanCoverType;
  table: RateTable;
  dob: IsoDate;
  startDate: IsoDate;
  ageBasis?: AgeBasis;
}

export interface LoanLinkedYear {
  year: number;
  age: number;
  sumInsured: Paise;
  premium: Paise;
}

export interface LoanLinkedPremium {
  years: LoanLinkedYear[];
  /** Single premium before GST: undiscounted sum of the yearly premiums. */
  net: Paise;
}

/**
 * Single premium for credit-life cover over the loan tenure. Level cover insures the
 * original principal every year; reducing cover insures the outstanding principal at
 * the start of each policy year. Each year is rated at the borrower's age that year.
 */
export function loanLinkedPremium(input: LoanLinkedInput): LoanLinkedPremium {
  if (input.table.kind !== "perMille") throw new PremiumError("UNSUPPORTED_TABLE", "Loan-linked cover needs a perMille rate table");
  validateRateTable(input.table);
  const schedule = amortizationSchedule(input.loan);
  const entryAge = ageOn(input.dob, input.startDate, input.ageBasis);
  const years: LoanLinkedYear[] = [];
  for (let y = 0; y * 12 < input.loan.tenureMonths; y++) {
    const sumInsured = input.cover === "level" ? input.loan.principal : schedule[y * 12]!.opening;
    const age = entryAge + y;
    years.push({ year: y + 1, age, sumInsured, premium: basePremium(input.table, age, sumInsured) });
  }
  return { years, net: years.reduce((s, y) => s + y.premium, 0) };
}

/** Sum insured in force during a given loan month (1-based) under reducing cover. */
export function reducingCoverAt(loan: Loan, month: number): Paise {
  if (!Number.isInteger(month) || month < 1 || month > loan.tenureMonths) throw new PremiumError("INVALID_PERIOD", "month outside loan tenure");
  return amortizationSchedule(loan)[month - 1]!.opening;
}
