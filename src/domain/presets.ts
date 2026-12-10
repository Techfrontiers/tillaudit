import { minor as m } from "./money";
import { newShift, signOffShift, verifyShift } from "./review";
import type { CurrencyCode, PresetDefinition, ShiftInput, ShiftRecord } from "./types";

const retail: ShiftInput = {
  shiftId: "sample-retail", tillRef: "Counter 1", industry: "retail", currency: "USD",
  openedAt: "2026-06-01T08:00:00Z", closedAt: "2026-06-01T16:00:00Z",
  openingFloat: m(5000), count: [{ face: m(1000), quantity: 14 }, { face: m(100), quantity: 1 }],
  grossSales: m(25200), netRevenue: m(24000), tax: m(1200),
  expected: { cash: m(10000), bank_qr: m(8000), card: m(6000), voucher: m(1200) },
  observed: {
    bank_qr: { amount: m(8000), receiptIds: ["bank"] },
    card: { amount: m(6000), receiptIds: ["card"] },
    voucher: { amount: m(1200), receiptIds: ["voucher"] },
  },
  paidOuts: [{ id: "out-1", receiptId: "supplies", amount: m(700) }],
  receipts: [
    { id: "bank", label: "Bank payment summary", kind: "batch", amount: m(8000) },
    { id: "card", label: "Card batch", kind: "batch", amount: m(6000) },
    { id: "voucher", label: "Reimbursable voucher", kind: "voucher", amount: m(1200) },
    { id: "supplies", label: "Counter supplies", kind: "paid_out", amount: m(700) },
    { id: "float", label: "Opening count sheet", kind: "handover", amount: m(5000) },
  ],
  comparisons: [], receiptLeads: [],
  policy: { denominations: [1000, 100, 25, 10, 5, 1].map(m), roundingIncrement: m(1),
    smallLimit: m(25), tenderTolerance: m(1) },
};

const cafe: ShiftInput = {
  ...structuredClone(retail), shiftId: "sample-cafe", industry: "cafe", currency: "THB", tillRef: "Cafe counter",
  count: [{ face: m(1000), quantity: 14 }, { face: m(100), quantity: 5 }],
  paidOuts: [], observed: { ...retail.observed, card: { amount: m(6500), receiptIds: ["card"] } },
  receipts: [
    ...retail.receipts.filter(r => r.id !== "card" && r.id !== "supplies"),
    { id: "card", label: "Card batch including split bill", kind: "batch", amount: m(6500) },
    { id: "split", label: "Card portion of a split bill", kind: "bill", amount: m(500) },
  ],
  policy: { denominations: [1000, 100, 50, 25].map(m), roundingIncrement: m(1), smallLimit: m(50), tenderTolerance: m(1) },
};
const station: ShiftInput = {
  ...structuredClone(retail), shiftId: "sample-station", industry: "station", currency: "EUR", tillRef: "Station counter",
  count: [{ face: m(1000), quantity: 15 }], paidOuts: [],
  receipts: [...retail.receipts.filter(r => r.id !== "supplies"),
    { id: "meter", label: "Priced fuel and charging summary", kind: "bill", amount: m(25200) }],
  policy: { denominations: [1000, 100, 20, 10, 5, 2, 1].map(m), roundingIncrement: m(1), smallLimit: m(20), tenderTolerance: m(1) },
};

export const industryPresets: readonly PresetDefinition[] = [
  { id: "retail", label: "Mini-Mart & Retail", seed: retail },
  { id: "cafe", label: "Cafe & Restaurant", seed: cafe },
  { id: "station", label: "Fuel & EV Station", seed: station },
];

function sample(seed: ShiftInput, day: string, currency: CurrencyCode = seed.currency): ShiftRecord {
  const date = "2026-06-" + day;
  return newShift({ ...seed, shiftId: "history-" + day, currency, openedAt: date + "T08:00:00Z",
    closedAt: date + "T16:00:00Z" }, "sample");
}

export const sampleShifts: readonly ShiftRecord[] = [
  sample({ ...retail, count: null }, "01"),
  verifyShift(sample(cafe, "02")),
  verifyShift(sample(retail, "03"), { amount: m(-200), note: "Drawer recounted at handover." }),
  verifyShift(sample({ ...retail, count: [{ face: m(100), quantity: 145 }],
    policy: { ...retail.policy, denominations: [1000, 100, 50].map(m) } }, "04", "INR"),
    { amount: m(200), note: "Extra cash confirmed by a second count." }),
  signOffShift(verifyShift(sample(station, "05")), "2026-06-05T16:15:00Z"),
];
