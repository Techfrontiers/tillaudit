import { expect, it } from "vitest";
import { currencies, parseMinorUnits, formatMinorUnits, minor, sumMinor, reconcile, validateShiftInput,
  parseAndValidateBackupV1, newShift, validateCashPolicy } from "@/domain";
import { at, discovery } from "./fixtures";

it.each(currencies)("T01 parses whole and fractional amounts in %s", currency => {
  expect(["12","12.3","12.34"].map(s => parseMinorUnits(s,currency))).toEqual([1200,1230,1234]);
});
it("T02 normalises negative zero and retains negative cents", () => {
  expect(parseMinorUnits("-0.01")).toBe(-1);
  expect(parseMinorUnits("-0.00")).toBe(0);
});
it.each(["1.234","NaN","Infinity","1e2","1,000","","$10","１２"])("T03 rejects invalid text %j", s => {
  expect(() => parseMinorUnits(s)).toThrow();
});
it("T04 checks the magnitude before narrowing", () => {
  expect(parseMinorUnits("90071992547409.91")).toBe(Number.MAX_SAFE_INTEGER);
  expect(() => parseMinorUnits("90071992547409.92")).toThrow();
});
it("T05 rejects an unsafe denomination extension", () => {
  expect(() => reconcile({ ...discovery(), count: [{face: minor(100), quantity: Number.MAX_SAFE_INTEGER}] })).toThrow();
});
it("T06 checks every subtotal even if later cancellation would fit", () => {
  expect(() => sumMinor([Number.MAX_SAFE_INTEGER,1,-1].map(minor))).toThrow();
});
it.each(currencies)("T07 displays the exact last two digits in %s", currency => {
  const whole = currency === "INR" ? "9,00,71,99,25,47,409" : "90,071,992,547,409";
  expect(formatMinorUnits(minor(Number.MAX_SAFE_INTEGER),currency)).toBe(currency+" "+whole+".91");
  expect(formatMinorUnits(minor(1),currency)).toBe(currency+" 0.01");
});
it("T08 rejects invalid fields and policies at entry and restore", () => {
  const base = discovery();
  const record = newShift(base);
  for (const change of [{openingFloat:-1},{count:[{face:100,quantity:0.5}]},{count:[{face:100,quantity:0},{face:100,quantity:1}]},
    {currency:"GBP"},{policy:{...base.policy,denominations:[1,1]}},{policy:{...base.policy,roundingIncrement:0}}]) {
    const input = {...base,...change};
    expect(validateShiftInput(input).ok).toBe(false);
    const shifts = [{...record,revisions:[{...record.revisions[0],input}]}];
    expect(parseAndValidateBackupV1(JSON.stringify({schemaVersion:1,exportedAt:at,shifts})).ok).toBe(false);
  }
  expect(validateCashPolicy({...base.policy,tenderTolerance:-1}).ok).toBe(false);
});
