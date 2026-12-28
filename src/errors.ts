export type PremiumErrorCode =
  | "INVALID_DATE"
  | "INVALID_AMOUNT"
  | "INVALID_RATE_TABLE"
  | "AGE_OUT_OF_RANGE"
  | "SUM_INSURED_OUT_OF_RANGE"
  | "SUM_INSURED_NOT_OFFERED"
  | "INVALID_PERIOD"
  | "UNSUPPORTED_TABLE";

/** Thrown for invalid inputs; `code` is stable for programmatic handling. */
export class PremiumError extends Error {
  constructor(public readonly code: PremiumErrorCode, message: string) {
    super(message);
    this.name = "PremiumError";
  }
}
