import { expect, it } from "vitest";
import { detect, minor, type RuleId, type ShiftInput } from "@/domain";
import { pair, receipt, tender, variance } from "./fixtures";

function matches(input: ShiftInput, rule: RuleId) {
  return detect(input).candidates.filter(c => c.rule === rule);
}
function ids(input: ShiftInput, rule: RuleId) {
  return matches(input,rule).map(c=>c.id);
}
const swap = "transposition:comparison:recorded:source";
it.each([["T12",-900,5400,4500],["T13",900,4500,5400]] as const)("%s recognises the evidenced digit swap", (_,d,a,b) => {
  expect(matches(pair(d,a,b),"transposition")).toEqual([expect.objectContaining({
    id:swap,receiptIds:["recorded","source"],operands:{recorded:a,source:b},explained:d,residual:0,
  })]);
});
it("T14 requires exactly two swapped digits and an explicit pair", () => {
  for(const input of [pair(108,123,231),pair(9,11,11),{...pair(-900,5400,4500),comparisons:[]}]) {
    expect(ids(input,"transposition")).toEqual([]);
  }
});
it("T15 reverses the predicted correction for paid-outs", () => {
  expect(ids(pair(900,5400,4500,-1),"transposition")).toEqual([swap]);
  expect(ids(pair(-900,5400,4500,-1),"transposition")).toEqual([]);
});
it.each([-1,1])("T16 matches exact bank offsets in direction %i", sign => {
  expect(matches(tender(sign*500,-sign*500,"bank_qr"),"tender")).toEqual([expect.objectContaining({
    id:"tender:bank_qr",residual:0,explained:sign*500,receiptIds:["bank"],
  })]);
});
it.each([-1,1])("T17 enforces a one-unit tolerance in direction %i", sign => {
  expect(matches(tender(sign*500,-sign*499),"tender")[0]?.residual).toBe(sign);
  expect(matches(tender(sign*500,-sign*498),"tender")).toEqual([]);
  const input=tender(sign*500,-sign*499);
  expect(matches({...input,policy:{...input.policy,tenderTolerance:minor(0)}},"tender")).toEqual([]);
});
it("T18 retains the negative residual of a voucher overshoot", () => {
  expect(matches(tender(500,-501,"voucher"),"tender")[0]).toMatchObject({id:"tender:voucher",residual:-1,explained:501});
});
it("T19 excludes same-sign and unknown differences", () => {
  const input=tender(500,500);
  input.policy={...input.policy,tenderTolerance:minor(2000)};
  expect(ids(input,"tender")).toEqual([]);
  expect(ids({...input,observed:{...input.observed,card:null}},"tender")).toEqual([]);
});
it.each([["missing",-700],["duplicate",700]] as const)("T20 matches a %s paid-out", (error,d) => {
  const input=variance(d);
  input.receipts=[...input.receipts,receipt("out",700,"paid_out")];
  input.receiptLeads=[{receiptId:"out",kind:"paid_out",error,cashEffect:-1}];
  expect(matches(input,"receipt")).toEqual([expect.objectContaining({id:"receipt:out:"+error+":-1:1",receiptIds:["out"],explained:d,residual:0})]);
});
function competing() {
  const input=variance(700);
  input.receipts=[...input.receipts,receipt("bill",350),receipt("allocation",700,"voucher")];
  input.receiptLeads=[{receiptId:"bill",kind:"bill",error:"missing",cashEffect:1},
    {receiptId:"allocation",kind:"voucher",error:"duplicate",cashEffect:-1}];
  return input;
}
it("T21 retains competing one- and two-occurrence leads", () => {
  expect(ids(competing(),"receipt")).toEqual(["receipt:allocation:duplicate:-1:1","receipt:bill:missing:1:2"]);
});
it("T22 excludes zero and wrong-direction leads", () => {
  const input=competing();
  input.receipts=input.receipts.map(r=>r.id==="bill"?receipt("bill",0):r);
  input.receiptLeads=input.receiptLeads.map(l=>l.kind==="voucher"?{...l,error:"missing"}:l);
  expect(ids(input,"receipt")).toEqual([]);
});
it.each([-1,1])("T23 preserves both compatible float hypotheses for sign %i", sign => {
  const found=matches(variance(500*sign),"float");
  expect(found.map(c=>c.id)).toEqual(sign>0?["float:counted:double_count","float:expected:omission"]:["float:counted:omission","float:expected:double_count"]);
  expect(found.map(c=>[c.explained,c.residual])).toEqual([[500*sign,0],[500*sign,0]]);
});
it.each([-1,1])("T24 checks both sides of a float sign reversal, direction %i", sign => {
  expect(ids(variance(1000*sign),"float")).toEqual(["float:"+(sign>0?"expected":"counted")+":sign_flip"]);
});
it("T25 excludes zero float and unmatched magnitude", () => {
  expect(ids(variance(500,0),"float")).toEqual([]);
  expect(ids(variance(501),"float")).toEqual([]);
});
it.each([["T26",102,5,-2,100],["T26",103,5,2,105],["T27",101,2,1,102]] as const)(
  "%s rounds receipt %i using increment %i", (_,amount,increment,d,rounded) => {
    const input=variance(d);
    input.policy={...input.policy,roundingIncrement:minor(increment)};
    input.receipts=[...input.receipts,receipt("sale",amount,"rounding")];
    expect(matches(input,"rounding")).toContainEqual(expect.objectContaining({id:"rounding:receipt:sale",receiptIds:["sale"],
      explained:d,residual:0,operands:{original:amount,rounded,increment}}));
});
it.each([-5,5])("T28 applies the size limit inclusively to a piece difference of %i", d => {
  const input=variance(d);
  expect(matches(input,"rounding")[0]).toMatchObject({id:"rounding:piece:5",variant:d>0?"extra_piece":"missing_piece",explained:d});
  expect(matches({...input,policy:{...input.policy,smallLimit:minor(4)}},"rounding")).toEqual([]);
});
it("T29 leaves an unsupported difference unexplained", () => {
  expect(detect(variance(3))).toMatchObject({candidates:[],unexplained:3});
});
it("T30 ranks exact matches before near matches and breaks ties by rule and ordinal ID", () => {
  const input=competing();
  input.observed={...input.observed,card:{amount:minor(-700),receiptIds:["card","bank"]},bank_qr:{amount:minor(-699),receiptIds:["bank"]}};
  const original=detect(input);
  expect(original.candidates.map(c=>c.id)).toEqual(["tender:card","receipt:allocation:duplicate:-1:1","receipt:bill:missing:1:2","tender:bank_qr"]);
  expect(original.candidates[0]?.receiptIds).toEqual(["bank","card"]);
  expect(detect({...input,receipts:[...input.receipts].reverse(),receiptLeads:[...input.receiptLeads].reverse(),
    observed:{...input.observed,card:{amount:minor(-700),receiptIds:["bank","card"]}}})).toEqual(original);
});
