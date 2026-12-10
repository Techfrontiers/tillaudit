import { expect, it } from "vitest";
import { currentRevision, evaluateGates, minor, newShift, reconcile } from "@/domain";
import { discovery, idle } from "./fixtures";

it("T09 reconciles the discovery drawer", () => {
  expect(reconcile(discovery())).toMatchObject({expectedCash:14300,countedCash:14100,cashDifference:-200,paidOutTotal:700});
});
it("T10 distinguishes an empty drawer from an unfinished count", () => {
  const empty=idle(), unfinished={...empty,count:null};
  expect(reconcile(empty).countedCash).toBe(0);
  expect(reconcile(unfinished)).toMatchObject({countedCash:null,cashDifference:null});
  expect(evaluateGates(currentRevision(newShift(empty)))).toEqual([]);
  expect(evaluateGates(currentRevision(newShift(unfinished)))).toContain("Count the cash in the drawer.");
});
it("T11 keeps a known cash difference when payment evidence is missing", () => {
  const input=discovery();
  for (const card of [null,{amount:minor(0),receiptIds:["card"]}]) {
    const totals=reconcile({...input,observed:{...input.observed,card}});
    expect(totals.methods.card).toMatchObject({observed:card ? 0 : null,difference:card ? -6000 : null});
    expect(totals.cashDifference).toBe(-200);
  }
});
