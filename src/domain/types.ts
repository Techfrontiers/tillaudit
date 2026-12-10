export type CurrencyCode = "USD" | "THB" | "INR" | "EUR";
declare const minorBrand: unique symbol;
export type MinorUnits = number & { readonly [minorBrand]: true };
export type PaymentMethodKey = "cash" | "bank_qr" | "card" | "voucher";
export type NonCash = Exclude<PaymentMethodKey, "cash">;
export type Industry = "retail" | "cafe" | "station";
export type ShiftStatus = "draft" | "in_review" | "verified" | "signed_off";
export type ISOInstant = string;
export type RefId = string;

export interface DenominationCount {
  face: MinorUnits;
  quantity: number;
}
export interface PaidOutItem {
  id: string;
  receiptId: RefId;
  amount: MinorUnits;
}
export interface ReceiptReference {
  id: RefId;
  label: string;
  kind: "bill" | "paid_out" | "voucher" | "handover" | "batch" | "rounding";
  amount: MinorUnits;
}
export interface EvidenceTotal {
  amount: MinorUnits;
  receiptIds: readonly RefId[];
}
export interface AmountPair {
  id: string;
  recordedId: RefId;
  sourceId: RefId;
  effectOnExpectedCash: 1 | -1;
}
export interface ReceiptLead {
  receiptId: RefId;
  kind: "bill" | "paid_out" | "voucher";
  error: "missing" | "duplicate";
  // Change in expected drawer cash when one missing item is recorded.
  cashEffect: 1 | -1;
}
export interface CashPolicy {
  denominations: readonly MinorUnits[];
  roundingIncrement: MinorUnits;
  smallLimit: MinorUnits;
  tenderTolerance: MinorUnits;
}
export interface ShiftInput {
  shiftId: string;
  tillRef: string;
  currency: CurrencyCode;
  industry: Industry;
  openedAt: ISOInstant;
  closedAt: ISOInstant;
  openingFloat: MinorUnits;
  count: readonly DenominationCount[] | null;
  grossSales: MinorUnits;
  netRevenue: MinorUnits;
  tax: MinorUnits;
  expected: Readonly<Record<PaymentMethodKey, MinorUnits>>;
  observed: Readonly<Record<NonCash, EvidenceTotal | null>>;
  paidOuts: readonly PaidOutItem[];
  receipts: readonly ReceiptReference[];
  comparisons: readonly AmountPair[];
  receiptLeads: readonly ReceiptLead[];
  policy: CashPolicy;
}
export interface MethodReconciliation {
  method: PaymentMethodKey;
  expected: MinorUnits;
  observed: MinorUnits | null;
  difference: MinorUnits | null;
}
export type RuleId = "transposition" | "tender" | "receipt" | "float" | "rounding";
export interface VarianceCandidate {
  id: string;
  rule: RuleId;
  variant: string;
  receiptIds: readonly RefId[];
  // Human-readable calculation uses these labelled integer operands.
  operands: Readonly<Record<string, MinorUnits>>;
  explained: MinorUnits;
  residual: MinorUnits;
}
export interface VarianceReport {
  methods: Readonly<Record<PaymentMethodKey, MethodReconciliation>>;
  cashDifference: MinorUnits | null;
  candidates: readonly VarianceCandidate[];
  unexplained: MinorUnits | null;
}
export type Account = "Cash" | "Bank/QR Clearing" | "Card Receivable"
  | "Vouchers Receivable" | "Paid-Out Expense" | "Sales Revenue"
  | "Tax/VAT Payable" | "Cash Short & Over";
export interface JournalLine {
  account: Account;
  side: "debit" | "credit";
  amount: MinorUnits;
}
export interface JournalEntry {
  shiftId: string;
  revision: number;
  currency: CurrencyCode;
  lines: readonly JournalLine[];
}
export interface ReviewDecision {
  candidateId: string;
  action: "confirm" | "dismiss";
  receiptIds: readonly RefId[];
  note: string;
}
export interface Revision {
  number: number;
  input: ShiftInput;
  decisions: readonly ReviewDecision[];
  residualReview: { amount: MinorUnits; note: string } | null;
}
export interface ShiftRecord {
  id: string;
  source: "user" | "sample";
  status: ShiftStatus;
  revisions: readonly Revision[];
  journal: JournalEntry | null;
  signedAt: ISOInstant | null;
}
export interface PresetDefinition {
  id: Industry;
  label: string;
  seed: ShiftInput;
}
export interface BackupPayloadV1 {
  schemaVersion: 1;
  exportedAt: ISOInstant;
  shifts: readonly ShiftRecord[];
}

export interface ValidationError {
  code: "invalid_input" | "out_of_range" | "review_required";
  message: string;
  path?: string;
}

export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; errors: readonly ValidationError[] };

export class DomainError extends Error {
  readonly issue: ValidationError;

  constructor(message: string, code: ValidationError["code"] = "invalid_input", path?: string) {
    super(message);
    this.name = "DomainError";
    this.issue = { code, message, path };
  }
}

export function attempt<T>(work: () => T): Result<T> {
  try {
    return { ok: true, value: work() };
  } catch (error) {
    if (!(error instanceof DomainError)) throw error;
    return { ok: false, errors: [error.issue] };
  }
}
