import { afterEach, expect, it, vi } from "vitest";
import { applyDecision, currentRevision, exportBackupV1, exportJournalCsv, minor, newShift, parseAndValidateBackupV1,
  parseCsv, reviseShift, signOffShift, verifyShift } from "@/domain";
import { previewBackup, readHistory, writeHistory } from "@/app/history-store";
import { at, csvHeader, decision, discovery, idle, posted, variance } from "./fixtures";

afterEach(()=>vi.unstubAllGlobals());
it("T47 preserves quoted fields, embedded line breaks and CRLF record boundaries", () => {
  const tillRef='Drawer, "one"\r\nNorth';
  const csv=exportJournalCsv(posted({...discovery(),tillRef}));
  expect(csv.startsWith(csvHeader)).toBe(true);
  expect(csv.endsWith("\r\n")).toBe(true);
  expect(csv).toContain('"Drawer, ""one""\r\nNorth"');
  expect(csv.replaceAll("\r\n","")).not.toMatch(/[\r\n]/);
  const rows=parseCsv(csv);
  expect(rows).toHaveLength(9);
  for(const row of rows.slice(1)) {
    expect(row).toHaveLength(9);
    expect(row[1]).toBe(tillRef);
  }
});
it.each(["=","+","-","@"])("T48 guards %s after whitespace, control and format characters", marker => {
  for(const prefix of [""," ","\t","\u0001","\u200b"," \u00a0\t\u2060"]) {
    const tillRef=prefix+marker+'review,"entry"';
    const rows=parseCsv(exportJournalCsv(posted({...discovery(),tillRef})));
    expect(rows.slice(1).every(row=>row[1]==="'"+tillRef)).toBe(true);
  }
});
it("T49 exports a typed debit separately from a numeric-looking till name", () => {
  const input=idle();
  input.tillRef="-123";
  input.grossSales=input.netRevenue=minor(123);
  input.expected={...input.expected,cash:minor(123)};
  input.count=[{face:minor(1),quantity:123}];
  const record=posted(input,0);
  expect(parseCsv(exportJournalCsv(record))[1]?.slice(1)).toEqual(["'-123",input.closedAt,"USD","1","1","Cash","123",""]);
  Object.assign(record.journal!.lines[0]!,{amount:"123"});
  expect(()=>exportJournalCsv(record)).toThrow();
});
it("T50 round-trips signed multi-revision history and earlier evidence", () => {
  const first=applyDecision(newShift(variance(500)),decision("float:expected:omission"));
  const checked=verifyShift(first,{amount:minor(500),note:"Count confirmed."});
  const revised=reviseShift(checked,variance(0));
  const signed=signOffShift(verifyShift(revised),at);
  expect(signed.revisions).toHaveLength(2);
  expect(parseAndValidateBackupV1(exportBackupV1([signed],at))).toEqual({
    ok:true,value:{schemaVersion:1,exportedAt:at,shifts:[signed]},
  });
});
it("T51 rejects the entire mixed backup for inconsistent records or metadata", () => {
  const valid=posted(), other=newShift({...variance(500),shiftId:"second"});
  const changed=(input:object)=>({...other,revisions:[{...currentRevision(other),input:{...currentRevision(other).input,...input}}]});
  for(const second of [valid,{...other,extra:true},changed({unexpected:0}),
    changed({paidOuts:[{id:"out",amount:1,receiptId:"absent"}]}),
    {...other,revisions:[{...currentRevision(other),decisions:[decision("unknown")]}]}]) {
    expect(()=>previewBackup(JSON.stringify({schemaVersion:1,exportedAt:at,shifts:[valid,second]}))).toThrow();
  }
  expect(()=>previewBackup(JSON.stringify({schemaVersion:2,exportedAt:at,shifts:[valid]}))).toThrow();
});
it("T52 rejects near-integer and overflowing raw JSON amounts", () => {
  const backup=exportBackupV1([newShift(idle())],at);
  for(const literal of ["0.0000000000000000000000001","1.00000000000000001","9007199254740993"]) {
    expect(parseAndValidateBackupV1(backup.replace('"openingFloat":0','"openingFloat":'+literal)).ok).toBe(false);
  }
  expect(Number("1.00000000000000001")).toBe(1);
});
it("T53 preview cancellation and a quota failure preserve saved and visible history", () => {
  let stored: string|null=null;
  const storage={getItem:vi.fn(()=>stored),setItem:vi.fn((_key:string,value:string)=>{stored=value;})};
  vi.stubGlobal("window",{localStorage:storage});
  writeHistory([posted()],[]);
  const original=stored;
  let visible=readHistory();
  const replacement=previewBackup(exportBackupV1([],at));
  expect(visible).toEqual([posted()]);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect(storage.setItem.mock.calls[0]?.[0]).toBe("tillaudit.history.v1");
  storage.setItem.mockImplementationOnce(()=>{throw new Error("Storage full");});
  expect(()=>{
    writeHistory(replacement,visible);
    visible=replacement;
  }).toThrow("Storage full");
  expect(stored).toBe(original);
  expect(visible).toEqual(readHistory());
  expect(visible).toEqual([posted()]);
  writeHistory(replacement,visible);
  expect(readHistory()).toEqual([]);
});
