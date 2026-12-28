import { PremiumError } from "./errors.js";

/** ISO calendar date, "YYYY-MM-DD". Interpreted as a UTC calendar day. */
export type IsoDate = string;
export type AgeBasis = "lastBirthday" | "nearestBirthday";

const MS_PER_DAY = 86_400_000;

function parts(date: IsoDate): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new PremiumError("INVALID_DATE", "Dates must be YYYY-MM-DD");
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new PremiumError("INVALID_DATE", "Date is not a real calendar day");
  }
  return [y, mo, d];
}

export const dayNumber = (date: IsoDate): number => {
  const [y, m, d] = parts(date);
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
};

/** Days from `from` to `to`; negative when `to` is earlier. */
export const daysBetween = (from: IsoDate, to: IsoDate): number => dayNumber(to) - dayNumber(from);

/** Adds whole years; 29 Feb rolls to 28 Feb in non-leap years. */
export function addYears(date: IsoDate, years: number): IsoDate {
  const [y, m, d] = parts(date);
  const ty = y + years;
  const lastDay = new Date(Date.UTC(ty, m, 0)).getUTCDate();
  return `${ty}-${String(m).padStart(2, "0")}-${String(Math.min(d, lastDay)).padStart(2, "0")}`;
}

/**
 * Age on a date. `lastBirthday` is completed years; `nearestBirthday` rounds up
 * once more than half the year since the last birthday has passed.
 */
export function ageOn(dob: IsoDate, on: IsoDate, basis: AgeBasis = "lastBirthday"): number {
  if (dayNumber(on) < dayNumber(dob)) throw new PremiumError("INVALID_DATE", "Date of birth is after the reference date");
  const [by] = parts(dob);
  const [oy] = parts(on);
  let age = oy - by;
  if (dayNumber(addYears(dob, age)) > dayNumber(on)) age -= 1;
  if (basis === "lastBirthday") return age;
  const last = dayNumber(addYears(dob, age));
  const next = dayNumber(addYears(dob, age + 1));
  return dayNumber(on) - last > (next - last) / 2 ? age + 1 : age;
}
