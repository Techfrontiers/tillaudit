import { expect, it } from "vitest";
import { applyDecision, currentRevision, detect, evaluateGates, exportJournalCsv, isExportEligible,
  minor, newShift, reviseShift, signOffShift, verifyShift, type ShiftRecord } from "@/domain";
import { at, decision, idle, posted, tender, variance } from "./fixtures";

function report(record: ShiftRecord) {
  const revision=currentRevision(record);
  return detect(revision.input,revision.decisions);
}
function blocked(record: ShiftRecord) {
  expect(record).toMatchObject({status:"in_review",journal:null});
  expect(isExportEligible(record)).toBe(false);
  expect(()=>exportJournalCsv(record)).toThrow();
}
it("T31 confirmation and dismissal preserve the original cash variance", () => {
  const start=newShift(tender(-500,499));
  const confirmed=applyDecision(start,decision("tender:card"));
  expect(report(start).unexplained).toBe(-500);
  expect(report(confirmed)).toMatchObject({cashDifference:-500,unexplained:-1});
  expect(report(applyDecision(confirmed,decision("tender:card","dismiss")))).toMatchObject({cashDifference:-500,unexplained:-500});
  for (const change of [{note:" "},{receiptIds:[]},{receiptIds:["unknown"]}]) {
    expect(()=>applyDecision(start,{...decision("tender:card"),...change})).toThrow();
  }
});
it("T32 switching exact matches consumes the difference once", () => {
  const first=applyDecision(newShift(variance(500)),decision("float:expected:omission"));
  const next=applyDecision(first,decision("float:counted:double_count"));
  expect(currentRevision(next).decisions.filter(d=>d.action==="confirm")).toEqual([decision("float:counted:double_count")]);
  expect(report(next).unexplained).toBe(0);
});
it("T33 a correction retains the old evidence and clears active approvals", () => {
  const input=tender(-500,500);
  const reviewed=verifyShift(applyDecision(newShift(input),decision("tender:card")),{amount:minor(-500),note:"Count checked."});
  const corrected={...input,expected:{...input.expected,card:minor(500),cash:minor(999500)}};
  const next=reviseShift(reviewed,corrected);
  expect(next.revisions[0]).toEqual(currentRevision(reviewed));
  expect(currentRevision(next)).toMatchObject({number:2,decisions:[],residualReview:null});
  expect(next.journal).toBeNull();
  expect(report(next)).toMatchObject({cashDifference:0,candidates:[]});
  expect(verifyShift(next).status).toBe("verified");
});
it("T34 blocks a payment split off by one", () => {
  const input=idle(); input.expected={...input.expected,cash:minor(1)};
  const next=verifyShift(newShift(input));
  blocked(next);
  expect(evaluateGates(currentRevision(next))).toContain("Check the payment split against gross sales.");
});
it("T35 blocks a net revenue and tax total off by one", () => {
  const next=verifyShift(newShift({...idle(),tax:minor(1)}));
  blocked(next);
  expect(evaluateGates(currentRevision(next))).toContain("Check net sales and tax against gross sales.");
});
it.each([499,500])("T36 a confirmed card offset of %i cannot authorise posting", other => {
  const reviewed=applyDecision(newShift(tender(-500,other)),decision("tender:card"));
  const next=verifyShift(reviewed,{amount:minor(-500),note:"Recount complete."});
  blocked(next);
  expect(evaluateGates(currentRevision(next))).toContain("Card total needs checking.");
});
it("T37 blocks missing payment evidence and rejects an unsupported zero", () => {
  const input=idle();
  blocked(verifyShift(newShift({...input,observed:{...input.observed,card:null}})));
  expect(()=>newShift({...input,observed:{...input.observed,card:{amount:minor(0),receiptIds:[]}}})).toThrow();
});
it("T38 requires acknowledgement of the original signed amount even after confirmation", () => {
  const reviewed=applyDecision(newShift(variance(-500)),decision("float:counted:omission"));
  expect(report(reviewed).unexplained).toBe(0);
  blocked(verifyShift(reviewed));
  blocked(verifyShift(reviewed,{amount:minor(0),note:"Checked."}));
  const verified=verifyShift(reviewed,{amount:minor(-500),note:"Drawer counted twice."});
  expect(verified.status).toBe("verified");
  expect(verified.journal?.lines).toContainEqual({account:"Cash Short & Over",amount:500,side:"debit"});
});
it("T46 repeated sign-off is idempotent and the close is locked", () => {
  const signed=signOffShift(posted(),at);
  expect(signOffShift(signed,"2026-06-11T18:00:00Z")).toBe(signed);
  expect(()=>reviseShift(signed,currentRevision(signed).input)).toThrow();
  expect(()=>applyDecision(signed,decision("tender:card"))).toThrow();
});
