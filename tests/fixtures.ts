import {
  industryPresets, minor as m, newShift, verifyShift, type ShiftInput,
  type NonCash, type ReceiptReference, type ReviewDecision,
} from "@/domain";

export const at = "2026-06-10T18:00:00Z";
export const csvHeader = "shift_id,till_reference,closed_at,currency,revision,line_number,account,debit_minor,credit_minor\r\n";

export function discovery(): ShiftInput {
  return { ...structuredClone(industryPresets[0]!.seed), shiftId: "test-close" };
}

export function receipt(id: string, amount: number, kind: ReceiptReference["kind"] = "bill"): ReceiptReference {
  return { id, label: "Test " + id, kind, amount: m(amount) };
}

export function idle(): ShiftInput {
  const zero = m(0);
  const batch = (id: string) => ({ amount: zero, receiptIds: [id] });
  return {
    ...discovery(), openingFloat: zero, grossSales: zero, netRevenue: zero, tax: zero,
    expected: { cash: zero, bank_qr: zero, card: zero, voucher: zero },
    observed: { bank_qr: batch("bank"), card: batch("card"), voucher: batch("voucher") },
    receipts: [receipt("bank", 0, "batch"), receipt("card", 0, "batch"), receipt("voucher", 0, "voucher")],
    paidOuts: [], count: [], policy: { denominations: [m(1), m(5)], roundingIncrement: m(5), smallLimit: m(5), tenderTolerance: m(1) },
  };
}

// Set the count independently of the production reconciliation calculation.
export function variance(difference: number, openingFloat = 500): ShiftInput {
  const base = idle();
  return { ...base, openingFloat: m(openingFloat), grossSales: m(1000000), netRevenue: m(1000000),
    expected: { ...base.expected, cash: m(1000000) },
    count: [{ face: m(1), quantity: 1000000 + openingFloat + difference }] };
}

export function tender(difference: number, other: number, method: NonCash = "card") {
  const input = variance(difference);
  const id = method === "bank_qr" ? "bank" : method;
  return { ...input, observed: { ...input.observed, [method]: { amount: m(other), receiptIds: [id] } } };
}

export function pair(difference: number, recorded: number, source: number, effect: 1 | -1 = 1): ShiftInput {
  const input = variance(difference);
  return { ...input, receipts: [...input.receipts, receipt("recorded", recorded), receipt("source", source)],
    comparisons: [{ id: "comparison", recordedId: "recorded", sourceId: "source", effectOnExpectedCash: effect }] };
}

export function decision(candidateId: string, action: ReviewDecision["action"] = "confirm"): ReviewDecision {
  return { candidateId, action, receiptIds: ["card"], note: "Checked the count and batch." };
}

export function posted(input = discovery(), difference = -200) {
  return verifyShift(newShift(input), difference ? { amount: m(difference), note: "Drawer recounted." } : null);
}
