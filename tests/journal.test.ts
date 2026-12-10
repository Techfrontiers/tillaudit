import { expect, it } from "vitest";
import { buildJournal, currentRevision, exportBackupV1, exportJournalCsv, minor, parseAndValidateBackupV1,
  validateJournal, type ShiftRecord } from "@/domain";
import { at, csvHeader, discovery, idle, posted, receipt } from "./fixtures";

it.each([["T39",14100,-200,9100,25200],["T40",14500,200,9500,25400]] as const)(
  "%s posts counted cash %i in canonical account order", (_,count,d,cash,total) => {
    const input={...discovery(),count:[{face:minor(100),quantity:count/100}]};
    const journal=posted(input,d).journal!;
    expect(journal.lines.map(l=>[l.account,l.side,l.amount])).toEqual([
      ["Cash","debit",cash],["Bank/QR Clearing","debit",8000],["Card Receivable","debit",6000],
      ["Vouchers Receivable","debit",1200],["Paid-Out Expense","debit",700],["Sales Revenue","credit",24000],
      ["Tax/VAT Payable","credit",1200],["Cash Short & Over",d<0?"debit":"credit",200],
    ]);
    for(const side of ["debit","credit"]) expect(journal.lines.filter(l=>l.side===side).reduce((n,l)=>n+l.amount,0)).toBe(total);
});
it("T41 a paid-out and cash decrease post on opposite sides", () => {
  const input=idle();
  input.openingFloat=minor(500);
  input.count=[{face:minor(1),quantity:300}];
  input.paidOuts=[{id:"payment",receiptId:"slip",amount:minor(200)}];
  input.receipts=[...input.receipts,receipt("slip",200,"paid_out")];
  expect(buildJournal(input).lines).toEqual([{account:"Cash",side:"credit",amount:200},{account:"Paid-Out Expense",side:"debit",amount:200}]);
});
it("T42 an idle shift exports only the header", () => {
  const record=posted(idle(),0);
  expect(record.journal?.lines).toEqual([]);
  expect(exportJournalCsv(record)).toBe(csvHeader);
});
it("T43 a net card refund reverses both accounts", () => {
  const input=idle();
  input.grossSales=input.netRevenue=minor(-100);
  input.expected={...input.expected,card:minor(-100)};
  input.observed={...input.observed,card:{amount:minor(-100),receiptIds:["card"]}};
  expect(buildJournal(input).lines).toEqual([{account:"Card Receivable",side:"credit",amount:100},{account:"Sales Revenue",side:"debit",amount:100}]);
});
function rejectsJournal(record: ShiftRecord) {
  expect(validateJournal(record.journal,currentRevision(record).input).ok).toBe(false);
  expect(()=>exportJournalCsv(record)).toThrow();
  expect(()=>exportBackupV1([record],at)).toThrow();
  expect(parseAndValidateBackupV1(JSON.stringify({schemaVersion:1,exportedAt:at,shifts:[record]})).ok).toBe(false);
}
it.each([{amount:0},{amount:-1},{amount:NaN},{amount:Infinity},{amount:0.1},{side:"both"},{amount:9101}])(
  "T44 rejects invalid journal line %j", patch => {
    const record=posted();
    Object.assign(record.journal!.lines[0]!,patch);
    rejectsJournal(record);
});
it("T45 rejects offsetting changes to a balanced journal", () => {
  const record=posted();
  for(const account of ["Cash","Sales Revenue"]) {
    const line=record.journal!.lines.find(l=>l.account===account)!;
    line.amount=minor(line.amount+1);
  }
  rejectsJournal(record);
});
