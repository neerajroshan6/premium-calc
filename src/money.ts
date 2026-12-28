import { PremiumError } from "./errors.js";

/** Integer amount in paise. All engine inputs and outputs use paise. */
export type Paise = number;

export const rupees = (amount: number): Paise => Math.round(amount * 100);
export const toRupees = (paise: Paise): number => paise / 100;

/** Rounds half away from zero to the nearest paisa. */
export const roundPaise = (value: number): Paise => Math.sign(value) * Math.round(Math.abs(value));

/** Percentage of an amount, rounded to the nearest paisa. */
export const percentOf = (amount: Paise, percent: number): Paise => roundPaise((amount * percent) / 100);

export function assertPaise(value: number, field: string, { allowZero = true } = {}): void {
  if (!Number.isSafeInteger(value) || value < 0 || (!allowZero && value === 0)) {
    throw new PremiumError("INVALID_AMOUNT", `${field} must be a ${allowZero ? "non-negative" : "positive"} integer amount in paise`);
  }
}
