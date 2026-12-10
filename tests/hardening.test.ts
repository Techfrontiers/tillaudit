import { afterEach, expect, it, vi } from "vitest";
import { applyDecision, currentRevision, exportBackupV1, exportJournalCsv, minor, newShift,
  parseAndValidateBackupV1, parseCsv, verifyShift } from "@/domain";
import { confirmRestore, prepareRestore, writeHistory } from "@/app/history-store";
import { updatePayment } from "@/components/PaymentEvidence";
import { at, decision, discovery, idle, posted, variance } from "./fixtures";

afterEach(() => vi.unstubAllGlobals());

it.each(["__proto__", "constructor", "prototype", "unlisted"])("rejects unlisted backup field %s", key => {
  const payload = JSON.parse(exportBackupV1([posted()], at));
  Object.defineProperty(payload.shifts[0].revisions[0].input.policy, key, {value: "unused", enumerable: true});
  expect(parseAndValidateBackupV1(JSON.stringify(payload)).ok).toBe(false);
});

it.each(["\t", "\r", "\n", "\ufeff", "\u2060", " \r\n\ufeff\u2060"])("protects CSV text after prefix %j", prefix => {
  for (const marker of ["=", "+", "-", "@"]) {
    const tillRef = prefix + marker + 'North, "one"';
    const csv = exportJournalCsv(posted({...discovery(), tillRef}));
    for (const row of parseCsv(csv).slice(1)) {
      expect(row).toHaveLength(9);
      expect(row[1]).toBe("'" + tillRef);
    }
  }
});

it.each(["decision", "acknowledgement"])("isolates a verified revision after a new %s", change => {
  const input = variance(500);
  const first = applyDecision(newShift(input),decision("float:expected:omission"));
  const verified = verifyShift(first,{amount:minor(500),note:"First count."});
  const next = change === "decision" ? applyDecision(verified, decision("float:counted:double_count","dismiss"))
    : verifyShift(verified,{amount:minor(500),note:"Second count."});
  const later = currentRevision(next);
  const earlier = next.revisions[0]!;
  later.input.tillRef = "Second counter";
  later.decisions[0]!.note = "Updated note.";
  expect(earlier.input.tillRef).toBe(input.tillRef);
  expect(earlier.decisions[0]!.note).toBe(currentRevision(first).decisions[0]!.note);
  expect(earlier.residualReview?.note).toBe("First count.");
});

function storageWith(initial: string) {
  let value = initial;
  const storage = {getItem: () => value, setItem: vi.fn((_key: string, next: string) => { value = next; })};
  vi.stubGlobal("window", {localStorage: storage});
  return storage;
}
it("allows explicit recovery of unreadable history while ordinary saves leave it intact", () => {
  const storage = storageWith("Unreadable history");
  const record = posted();
  expect(() => writeHistory([record], [])).toThrow();
  const plan = prepareRestore(exportBackupV1([record], at));
  expect(plan.count).toBeNull();
  expect(storage.setItem).not.toHaveBeenCalled();
  confirmRestore(plan);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect(parseAndValidateBackupV1(storage.getItem())).toMatchObject({ok:true,value:{shifts:[record]}});
});
it("requires another preview if history changes after restore confirmation is prepared", () => {
  const storage = storageWith(exportBackupV1([posted()], at));
  const plan = prepareRestore(exportBackupV1([], at));
  expect(plan.count).toBe(1);
  storage.setItem("tillaudit.history.v1", "New contents");
  expect(() => confirmRestore(plan)).toThrow("changed");
  expect(storage.getItem()).toBe("New contents");
});

function payment(amount: string, refs: string) {
  const data = new FormData();
  data.set("amount", amount);
  data.set("refs", refs);
  return data;
}
it("reuses a payment reference after marking its method unconfirmed", () => {
  const input = idle();
  input.observed = {...input.observed, card:null};
  const next = updatePayment(input,"card",payment("-2.00","card"));
  expect(next.observed.card).toEqual({amount:-200,receiptIds:["card"]});
  expect(next.receipts.find(r => r.id === "card")?.amount).toBe(200);
  expect(input.receipts.find(r => r.id === "card")?.amount).toBe(0);
});
it("stores the individual amounts of new receipts in a combined observation", () => {
  const data = payment("6.50", "first, second");
  expect(() => updatePayment(idle(),"card",data)).toThrow();
  data.set("receipt-first","2.50");
  data.set("receipt-second","4.00");
  const next = updatePayment(idle(),"card",data);
  expect(next.receipts.slice(-2).map(r=>r.amount)).toEqual([250,400]);
  expect(next.observed.card?.amount).toBe(650);
});
