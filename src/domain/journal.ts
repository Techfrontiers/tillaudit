import { absMinor, minor, subMinor, sumMinor } from "./money";
import { postingBlockers, reconcile } from "./reconcile";
import { attempt, type Account, type JournalEntry, type JournalLine, type MinorUnits, type ShiftInput } from "./types";
import { choice, fields, identifier, list, positive, requireValue, unique } from "./validate";

const accounts = ["Cash", "Bank/QR Clearing", "Card Receivable", "Vouchers Receivable",
  "Paid-Out Expense", "Sales Revenue", "Tax/VAT Payable", "Cash Short & Over"] as const;
export const journalShape = fields({
  shiftId: identifier, revision: positive, currency: choice("USD", "THB", "INR", "EUR"),
  lines: list(fields({ account: choice(...accounts), side: choice("debit", "credit"), amount: positive })),
});

function assertBalance(lines: readonly JournalLine[]) {
  const total = (side: JournalLine["side"]) => sumMinor(lines.filter(l => l.side === side).map(l => l.amount));
  requireValue(total("debit") === total("credit"), "The debit and credit totals must match.");
}

export function buildJournal(input: ShiftInput, revision = 1): JournalEntry {
  positive(revision, "revision");
  const totals = reconcile(input);
  const blockers = postingBlockers(input, totals);
  requireValue(!blockers.length, blockers.join(" "));
  const lines: JournalLine[] = [];
  function post(account: Account, signed: MinorUnits, natural: JournalLine["side"]) {
    if (minor(signed) === 0) return;
    const opposite = natural === "debit" ? "credit" : "debit";
    lines.push({ account, side: signed > 0 ? natural : opposite, amount: absMinor(signed) });
  }
  post("Cash", subMinor(totals.countedCash!, input.openingFloat), "debit");
  post("Bank/QR Clearing", totals.methods.bank_qr.observed!, "debit");
  post("Card Receivable", totals.methods.card.observed!, "debit");
  post("Vouchers Receivable", totals.methods.voucher.observed!, "debit");
  post("Paid-Out Expense", totals.paidOutTotal, "debit");
  post("Sales Revenue", input.netRevenue, "credit");
  post("Tax/VAT Payable", input.tax, "credit");
  post("Cash Short & Over", totals.cashDifference!, "credit");
  assertBalance(lines);
  return { shiftId: input.shiftId, currency: input.currency, revision, lines };
}

export function assertJournal(value: unknown, input: ShiftInput, revision?: number): asserts value is JournalEntry {
  journalShape(value, "journal");
  const entry = value as JournalEntry;
  requireValue(entry.shiftId === input.shiftId && entry.currency === input.currency &&
    (revision === undefined || entry.revision === revision), "Match the journal to the current shift and currency.");
  unique(entry.lines.map(line => line.account), "List each account only once.");
  assertBalance(entry.lines);
  const expected = buildJournal(input, revision ?? entry.revision);
  requireValue(expected.lines.length === entry.lines.length && expected.lines.every((line, index) => {
    const saved = entry.lines[index];
    return saved?.account === line.account && saved.side === line.side && saved.amount === line.amount;
  }), "The journal no longer matches the shift figures.");
}

export function validateJournal(entry: unknown, input: ShiftInput, revision?: number) {
  return attempt(() => { assertJournal(entry, input, revision); return entry; });
}
