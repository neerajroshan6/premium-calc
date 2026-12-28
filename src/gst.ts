import { assertPaise, percentOf, roundPaise, type Paise } from "./money.js";

export interface GstOptions {
  /** GST rate in percent. Defaults to 18. */
  ratePercent?: number;
  /** IGST applies across states; CGST + SGST apply within one state. */
  interState?: boolean;
}

export interface GstBreakdown {
  net: Paise;
  cgst: Paise;
  sgst: Paise;
  igst: Paise;
  gst: Paise;
  gross: Paise;
}

function split(net: Paise, gst: Paise, interState: boolean): GstBreakdown {
  // Odd paisa goes to SGST so CGST + SGST always equals the total.
  const cgst = interState ? 0 : Math.floor(gst / 2);
  return { net, cgst, sgst: interState ? 0 : gst - cgst, igst: interState ? gst : 0, gst, gross: net + gst };
}

/** Adds GST on top of a net premium. */
export function applyGst(net: Paise, { ratePercent = 18, interState = false }: GstOptions = {}): GstBreakdown {
  assertPaise(net, "net");
  return split(net, percentOf(net, ratePercent), interState);
}

/** Splits a GST-inclusive amount into net and tax. */
export function extractGst(gross: Paise, { ratePercent = 18, interState = false }: GstOptions = {}): GstBreakdown {
  assertPaise(gross, "gross");
  const net = roundPaise((gross * 100) / (100 + ratePercent));
  return split(net, gross - net, interState);
}
