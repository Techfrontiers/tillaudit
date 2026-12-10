import { DomainError, type CurrencyCode, type MinorUnits } from "./types";

export function minor(value: number): MinorUnits {
  if (!Number.isSafeInteger(value)) {
    throw new DomainError("Enter an amount within the supported range.", "out_of_range");
  }
  return (value === 0 ? 0 : value) as MinorUnits;
}

export const currencies = ["USD", "THB", "INR", "EUR"] as const;

export function parseMinorUnits(text: string, currency: CurrencyCode = "USD"): MinorUnits {
  if (!currencies.includes(currency)) throw new DomainError("Choose a supported currency.");
  const match = typeof text === "string" && /^(-?)([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(text.trim());
  if (!match) throw new DomainError("Enter an amount with up to two decimal places.");
  const magnitude = BigInt(match[2]! + (match[3] ?? "").padEnd(2, "0"));
  if (magnitude > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new DomainError("Enter a smaller amount.", "out_of_range");
  }
  return minor(Number(match[1] ? -magnitude : magnitude));
}

export function addMinor(a: MinorUnits, b: MinorUnits): MinorUnits {
  return minor(minor(a) + minor(b));
}

export function subMinor(a: MinorUnits, b: MinorUnits): MinorUnits {
  return minor(minor(a) - minor(b));
}

export function mulMinor(amount: MinorUnits, factor: number): MinorUnits {
  return minor(minor(amount) * minor(factor));
}

export function negateMinor(amount: MinorUnits): MinorUnits {
  return minor(-minor(amount));
}

export function absMinor(amount: MinorUnits): MinorUnits {
  return minor(Math.abs(minor(amount)));
}

export function sumMinor(values: readonly MinorUnits[]): MinorUnits {
  return values.reduce(addMinor, minor(0));
}

export function formatMinorUnits(amount: MinorUnits, currency: CurrencyCode): string {
  if (!currencies.includes(currency)) throw new DomainError("Choose a supported currency.");
  const digits = String(absMinor(amount)).padStart(3, "0");
  const whole = BigInt(digits.slice(0, -2));
  const grouped = whole.toLocaleString(currency === "INR" ? "en-IN" : "en-US");
  return `${amount < 0 ? "-" : ""}${currency} ${grouped}.${digits.slice(-2)}`;
}
