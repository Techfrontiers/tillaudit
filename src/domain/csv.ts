import { assertShiftRecord, currentRevision } from "./review";
import type { ShiftRecord } from "./types";
import { requireValue } from "./validate";

const header = "shift_id,till_reference,closed_at,currency,revision,line_number,account,debit_minor,credit_minor";

function textCell(original: string): string {
  const guarded = /^[\p{White_Space}\p{Cc}\p{Cf}]*[=+\-@]/u.test(original) ? "'" + original : original;
  return /[",\r\n]/.test(guarded) ? '"' + guarded.replaceAll('"', '""') + '"' : guarded;
}

export function exportJournalCsv(record: ShiftRecord): string {
  assertShiftRecord(record);
  requireValue(record.journal && (record.status === "verified" || record.status === "signed_off"),
    "Verify the shift before exporting the journal.");
  const { input } = currentRevision(record);
  const rows = [header];
  for (const [index, line] of record.journal.lines.entries()) {
    const amount = String(line.amount);
    rows.push([textCell(input.shiftId), textCell(input.tillRef), textCell(input.closedAt), textCell(input.currency),
      String(record.journal.revision), String(index + 1), textCell(line.account),
      line.side === "debit" ? amount : "", line.side === "credit" ? amount : ""].join(","));
  }
  return rows.join("\r\n") + "\r\n";
}

export function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  if (csv.length === 0) return rows;
  let row: string[] = [];
  let position = 0;
  while (position <= csv.length) {
    let value = "";
    if (csv[position] === '"') {
      position++;
      while (true) {
        const quote = csv.indexOf('"', position);
        requireValue(quote >= 0, "Check the quotation marks in the file.");
        value += csv.slice(position, quote);
        position = quote + 1;
        if (csv[position] !== '"') break;
        value += '"';
        position++;
      }
    } else {
      const start = position;
      while (position < csv.length && !/[",\r\n]/.test(csv[position]!)) position++;
      value = csv.slice(start, position);
    }
    row.push(value);
    if (position === csv.length) { rows.push(row); break; }
    if (csv[position] === ",") { position++; continue; }
    requireValue(csv.startsWith("\r\n", position), "Check the column or row ending in the file.");
    rows.push(row);
    position += 2;
    if (position === csv.length) break;
    row = [];
  }
  return rows;
}
