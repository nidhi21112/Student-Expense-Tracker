// Money is handled as whole paise (integers) everywhere in app code, so
// 0.10 + 0.20 is exactly 0.30 and never 0.30000000000000004.

const DECIMAL = /^(\d{1,10})(?:\.(\d{1,2}))?$/;

/** Parses "250", "250.5" or 250.5 into paise. Returns null when it is not a plain amount with at most 2 decimals. */
export function toPaise(value: string | number): number | null {
  const text = typeof value === "number" ? String(value) : value.trim();
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const whole = match[1] ?? "0";
  const fraction = (match[2] ?? "").padEnd(2, "0");
  return Number(whole) * 100 + Number(fraction);
}

/** 30050 -> "300.50" (for inputs and for sending to the database). */
export function paiseToDecimal(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 330000 -> "₹3,300.00" */
export function formatINR(paise: number): string {
  return inr.format(paise / 100);
}
