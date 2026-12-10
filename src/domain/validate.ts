import { currencies } from "./money";
import { attempt, DomainError, type CashPolicy, type Result, type ShiftInput } from "./types";

export function requireValue(condition: unknown, message: string, path?: string): asserts condition {
  if (!condition) throw new DomainError(message, "invalid_input", path);
}

export function isInstant(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) return false;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return false;
  const [seconds, fraction = ""] = value.slice(0, -1).split(".");
  return new Date(time).toISOString() === seconds + "." + fraction.padEnd(3, "0") + "Z";
}

// Schemas are used for both live input and untrusted backup data.
type Shape = (value: unknown, path: string) => void;
function scalar(test: (value: unknown) => boolean, message: string): Shape {
  return (value, path) => requireValue(test(value), message, path);
}
export const nonblank = scalar(v => typeof v === "string" && !!v.trim(), "Enter the missing text.");
export const textValue = scalar(v => typeof v === "string", "Check the text in this field.");
export const identifier = scalar(v => typeof v === "string" && /^[A-Za-z0-9_-]+$/.test(v), "Check the reference.");
export const instant = scalar(isInstant, "Check the date and time.");
export const integer = scalar(Number.isSafeInteger, "Enter a whole amount within the supported range.");
export const positive = scalar(v => typeof v === "number" && Number.isSafeInteger(v) && v > 0, "Enter a positive whole amount.");
const nonnegative = scalar(v => typeof v === "number" && Number.isSafeInteger(v) && v >= 0, "Enter zero or a positive whole amount.");
export function choice(...choices: readonly (number | string)[]): Shape {
  return scalar(v => choices.some(c => c === v), "Choose one of the available options.");
}
export function nullable(shape: Shape): Shape {
  return (v, path) => { if (v !== null) shape(v, path); };
}
export function list(shape: Shape): Shape {
  return (v, path) => {
    requireValue(Array.isArray(v), "Check the list of items.", path);
    for (let i = 0; i < v.length; i++) shape(v[i], path + "[" + i + "]");
  };
}
export function fields(schema: Record<string, Shape>): Shape {
  return (v, path) => {
    requireValue(v !== null && typeof v === "object" && !Array.isArray(v), "Check the details for this entry.", path);
    const obj = v as Record<string, unknown>;
    requireValue(Object.keys(obj).every(key => Object.hasOwn(schema, key)), "This entry has an unexpected field.", path);
    for (const [key, check] of Object.entries(schema)) {
      requireValue(Object.hasOwn(obj, key), "This entry is missing a field.", path + "." + key);
      check(obj[key], path + "." + key);
    }
  };
}

export function unique(values: readonly (string | number)[], message: string) {
  requireValue(new Set(values).size === values.length, message);
}

export const nonCashMethods = ["bank_qr", "card", "voucher"] as const;
const evidence = nullable(fields({ amount: integer, receiptIds: list(identifier) }));
const policyShape = fields({
  denominations: list(positive), roundingIncrement: positive, smallLimit: nonnegative, tenderTolerance: nonnegative,
});
const inputShape = fields({
  shiftId: identifier, tillRef: nonblank, currency: choice(...currencies), industry: choice("retail", "cafe", "station"),
  openedAt: instant, closedAt: instant, openingFloat: nonnegative,
  count: nullable(list(fields({ face: positive, quantity: nonnegative }))),
  grossSales: integer, netRevenue: integer, tax: integer,
  expected: fields({ cash: integer, bank_qr: integer, card: integer, voucher: integer }),
  observed: fields({ bank_qr: evidence, card: evidence, voucher: evidence }),
  paidOuts: list(fields({ id: identifier, receiptId: identifier, amount: positive })),
  receipts: list(fields({ id: identifier, label: nonblank, kind: choice("bill", "paid_out", "voucher", "handover", "batch", "rounding"), amount: nonnegative })),
  comparisons: list(fields({ id: identifier, recordedId: identifier, sourceId: identifier, effectOnExpectedCash: choice(-1, 1) })),
  receiptLeads: list(fields({ receiptId: identifier, kind: choice("bill", "paid_out", "voucher"), error: choice("missing", "duplicate"), cashEffect: choice(-1, 1) })),
  policy: policyShape,
});

export function assertCashPolicy(value: unknown): asserts value is CashPolicy {
  policyShape(value, "policy");
  unique((value as CashPolicy).denominations, "List each denomination only once.");
}
export function validateCashPolicy(value: unknown): Result<CashPolicy> {
  return attempt(() => { assertCashPolicy(value); return value; });
}

export function assertShiftInput(value: unknown): asserts value is ShiftInput {
  inputShape(value, "shift");
  const input = value as ShiftInput;
  assertCashPolicy(input.policy);
  requireValue(Date.parse(input.closedAt) > Date.parse(input.openedAt), "The shift must close after it opens.");
  const counts = input.count ?? [];
  unique(counts.map(c => c.face), "Count each denomination only once.");
  requireValue(counts.every(c => input.policy.denominations.includes(c.face)), "Choose a denomination used by this till.");
  const receipts = new Map(input.receipts.map(r => [r.id, r]));
  requireValue(receipts.size === input.receipts.length, "Give each receipt a different reference.");
  unique(input.paidOuts.map(p => p.id), "Give each paid-out a different entry reference.");
  for (const item of input.paidOuts) {
    const receipt = receipts.get(item.receiptId);
    requireValue(receipt?.kind === "paid_out" && receipt.amount === item.amount, "Match each paid-out to a receipt for the same amount.");
  }
  unique(input.comparisons.map(c => c.id), "Give each comparison a different reference.");
  for (const pair of input.comparisons) {
    requireValue(pair.recordedId !== pair.sourceId && receipts.has(pair.recordedId) && receipts.has(pair.sourceId), "Choose two separate receipts for comparison.");
  }
  for (const lead of input.receiptLeads) {
    requireValue(receipts.get(lead.receiptId)?.kind === lead.kind, "Check the receipt for the suggested cause.");
    if (lead.kind === "paid_out") requireValue(lead.cashEffect === -1, "A paid-out must reduce expected cash.");
  }
  for (const method of nonCashMethods) {
    const observed = input.observed[method];
    if (observed === null) continue;
    unique(observed.receiptIds, "List each payment reference only once.");
    requireValue(observed.receiptIds.length > 0 && observed.receiptIds.every(id => receipts.has(id)), "Attach payment evidence, even for a zero total.", "observed." + method);
  }
}
export function validateShiftInput(value: unknown): Result<ShiftInput> {
  return attempt(() => { assertShiftInput(value); return value; });
}
