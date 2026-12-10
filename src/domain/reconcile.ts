import { addMinor, mulMinor, subMinor, sumMinor } from "./money";
import type { MethodReconciliation, MinorUnits, PaymentMethodKey, ShiftInput } from "./types";
import { assertShiftInput, nonCashMethods } from "./validate";

export function ordinal(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
function methodTotal(method: PaymentMethodKey, expected: MinorUnits, observed: MinorUnits | null): MethodReconciliation {
  return { method, expected, observed, difference: observed === null ? null : subMinor(observed, expected) };
}
export function reconcile(input: ShiftInput) {
  assertShiftInput(input);
  const paidOuts = [...input.paidOuts].sort((a, b) => ordinal(a.id, b.id));
  const paidOutTotal = sumMinor(paidOuts.map(item => item.amount));
  const expectedCash = subMinor(addMinor(input.openingFloat, input.expected.cash), paidOutTotal);
  const countedCash = input.count === null ? null : sumMinor([...input.count]
    .sort((a, b) => a.face - b.face)
    .map(item => mulMinor(item.face, item.quantity)));
  const nonCash = (key: typeof nonCashMethods[number]) =>
    methodTotal(key, input.expected[key], input.observed[key]?.amount ?? null);
  const methods = {
    cash: methodTotal("cash", expectedCash, countedCash),
    bank_qr: nonCash("bank_qr"), card: nonCash("card"), voucher: nonCash("voucher"),
  };
  return { methods, paidOutTotal, expectedCash, countedCash, cashDifference: methods.cash.difference };
}

export function postingBlockers(input: ShiftInput, totals = reconcile(input)): string[] {
  const issues: string[] = [];
  if (totals.countedCash === null) issues.push("Count the cash in the drawer.");
  if (sumMinor([input.expected.bank_qr, input.expected.card, input.expected.cash, input.expected.voucher]) !== input.grossSales)
    issues.push("Check the payment split against gross sales.");
  if (addMinor(input.netRevenue, input.tax) !== input.grossSales)
    issues.push("Check net sales and tax against gross sales.");
  const labels = { bank_qr: "Bank/QR", card: "Card", voucher: "Voucher" };
  for (const method of nonCashMethods) {
    const difference = totals.methods[method].difference;
    if (difference === null) issues.push("Attach evidence for the " + labels[method] + " total.");
    else if (difference !== 0) issues.push(labels[method] + " total needs checking.");
  }
  return issues;
}
