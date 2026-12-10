import { expect, it } from "vitest";
import { currencies, detect, minor, newShift, parseMinorUnits, verifyShift } from "@/domain";
import { idle, pair, receipt } from "./fixtures";

const cases=200;
function generator(seed: number) {
  let state=seed>>>0;
  return (low:number,high:number) => {
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return low+Math.floor((state/4294967296)*(high-low+1));
  };
}
it("T55 every evidenced journal balances and posts the actual signed cash movement", () => {
  const draw=generator(55001);
  for(let i=0;i<cases;i++) {
    const input=idle();
    const cash=draw(-500,500), bank=draw(-500,500), card=draw(-500,500), voucher=draw(-500,500);
    const paid=draw(0,200), difference=draw(-50,50), opening=1000;
    const count=opening+cash-paid+difference;
    const gross=cash+bank+card+voucher, tax=draw(-60,60);
    input.openingFloat=minor(opening);
    input.expected={cash:minor(cash),bank_qr:minor(bank),card:minor(card),voucher:minor(voucher)};
    input.grossSales=minor(gross);
    input.netRevenue=minor(gross-tax);
    input.tax=minor(tax);
    input.count=[{face:minor(1),quantity:count}];
    input.receipts=[receipt("bank",Math.abs(bank),"batch"),receipt("card",Math.abs(card),"batch"),receipt("voucher",Math.abs(voucher),"voucher")];
    if(paid) {
      input.receipts=[...input.receipts,receipt("slip",paid,"paid_out")];
      input.paidOuts=[{id:"expense",receiptId:"slip",amount:minor(paid)}];
    }
    input.observed={bank_qr:{amount:minor(bank),receiptIds:["bank"]},card:{amount:minor(card),receiptIds:["card"]},
      voucher:{amount:minor(voucher),receiptIds:["voucher"]}};
    const record=verifyShift(newShift(input),difference?{amount:minor(difference),note:"Count checked."}:null);
    expect(record.status,"Generated close "+i).toBe("verified");
    const lines=record.journal!.lines;
    expect(lines.every(l=>Number.isSafeInteger(l.amount)&&l.amount>0)).toBe(true);
    const total=(side:"debit"|"credit")=>lines.filter(l=>l.side===side).reduce((sum,l)=>sum+BigInt(l.amount),0n);
    expect(total("debit")).toBe(total("credit"));
    const movement=lines.find(l=>l.account==="Cash");
    expect(movement?(movement.side==="debit"?movement.amount:-movement.amount):0).toBe(count-opening);
    expect(lines.filter(l=>l.account==="Cash Short & Over")).toEqual(difference?[{
      account:"Cash Short & Over",side:difference>0?"credit":"debit",amount:Math.abs(difference),
    }]:[]);
  }
});
it("T56 only evidenced digit swaps in the predicted direction explain the variance", () => {
  const draw=generator(56001);
  for(let i=0;i<cases;i++) {
    const digits=String(draw(10000,99999)).split("");
    const positions: [number,number][]=[];
    for(let a=0;a<digits.length;a++) for(let b=a+1;b<digits.length;b++) {
      if(digits[a]!==digits[b] && (a!==0 || digits[b]!=="0")) positions.push([a,b]);
    }
    if(!positions.length) { i--; continue; }
    const [a,b]=positions[draw(0,positions.length-1)]!;
    const recorded=Number(digits.join(""));
    [digits[a],digits[b]]=[digits[b]!,digits[a]!];
    const source=Number(digits.join(""));
    const effect=i%2===0?1:-1;
    const d=(source-recorded)*effect;
    expect(Math.abs(d)%9).toBe(0);
    const input=pair(d,recorded,source,effect);
    const swaps=detect(input).candidates.filter(c=>c.rule==="transposition");
    expect(swaps).toEqual([expect.objectContaining({id:"transposition:comparison:recorded:source",
      receiptIds:["recorded","source"],explained:d,residual:0})]);
    for(const wrong of [{...input,comparisons:[]},pair(-d,recorded,source,effect)]) {
      expect(detect(wrong).candidates.filter(c=>c.rule==="transposition")).toEqual([]);
    }
  }
});
it("T57 round-trips signed safe integers in each currency", () => {
  const draw=generator(57001);
  const edges=[0,1,-1,Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER];
  for(let i=0;i<cases;i++) {
    const value=edges[i]??(draw(0,2097151)*4294967296+draw(0,4294967295))*(i%2===0?1:-1);
    const absolute=BigInt(Math.abs(value));
    const text=(value<0?"-":"")+(absolute/100n)+"."+String(absolute%100n).padStart(2,"0");
    for(const currency of currencies) expect(parseMinorUnits(text,currency)).toBe(value);
  }
});
