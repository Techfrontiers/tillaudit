"use client";
import { currencies, parseMinorUnits, type CurrencyCode, type MinorUnits } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { paymentNames } from "./ui";
export function decimal(value: MinorUnits) {
  const digits = String(value).replace("-","").padStart(3,"0");
  return (value < 0 ? "-" : "") + digits.slice(0,-2) + "." + digits.slice(-2);
}
const amounts = {openingFloat:"Opening float",grossSales:"Gross sales",netRevenue:"Net revenue",tax:"Tax / VAT"};
export function ShiftForm() {
  const { input, edit, act, start, record } = useShift();
  return <form className="card" onSubmit={e=>{
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read = (key:string)=>String(data.get(key) ?? "");
    const utc = (key:string) => {
      const local = read(key);
      return (local.length === 16 ? local + ":00" : local) + "Z";
    };
    const amount = (key:string)=>parseMinorUnits(read(key),input.currency);
    act(()=>edit({...input,tillRef:read("till"),openedAt:utc("open"),closedAt:utc("close"),
      openingFloat:amount("openingFloat"),grossSales:amount("grossSales"),netRevenue:amount("netRevenue"),tax:amount("tax"),
      expected:{cash:amount("cash"),bank_qr:amount("bank_qr"),card:amount("card"),voucher:amount("voucher")}}));
  }}><h2>Shift details</h2><fieldset disabled={record.status==="signed_off"}><div className="fields">
    <label>Till reference<input name="till" defaultValue={input.tillRef} required/></label>
    <label>Currency<select value={input.currency} onChange={e=>{if(window.confirm("Start a new shift in this currency? Your saved shift stays in history.")) start(e.target.value as CurrencyCode);}}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
    {(["openedAt","closedAt"] as const).map((k,i)=><label key={k}>{i?"Closing":"Opening"} time (UTC)<input type="datetime-local" step="any" name={i?"close":"open"} required defaultValue={input[k].slice(0,-1)}/></label>)}
    {(Object.keys(amounts) as (keyof typeof amounts)[]).map(k=><label key={k}>{amounts[k]}<input name={k} inputMode="decimal" defaultValue={decimal(input[k])} required/></label>)}</div>
    <h3>Expected payments</h3><div className="fields">{(Object.keys(paymentNames) as (keyof typeof paymentNames)[]).map(k=><label key={k}>{paymentNames[k]}<input name={k} inputMode="decimal" defaultValue={decimal(input.expected[k])} required/></label>)}</div>
    <button className="primary">Save shift details</button></fieldset></form>;
}
