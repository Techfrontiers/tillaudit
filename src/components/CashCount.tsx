"use client";
import { useState } from "react";
import { minor, mulMinor, type MinorUnits } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { money } from "./ui";
export function CashCount() {
  const {input,edit,act,record} = useShift();
  const [quantities,setQuantities] = useState<Record<string,string>>(()=>Object.fromEntries((input.count??[]).map(c=>[c.face,String(c.quantity)])));
  function quantity(face:MinorUnits) { return minor(Number(quantities[face] || "0")); }
  function extended(face:MinorUnits) {
    try {return money(mulMinor(face,quantity(face)),input.currency);} catch {return "Check quantity";}
  }
  return <form className="card" id="cash-count" tabIndex={-1} onSubmit={e=>{e.preventDefault();act(()=>edit({...input,count:input.policy.denominations.map(face=>({face,quantity:quantity(face)})).filter(c=>c.quantity>0)}));}}>
    <div className="section-heading"><h2>Cash count</h2><span className="pill">{input.count===null?"Not counted":"Count confirmed"}</span></div>
    <fieldset disabled={record.status==="signed_off"}><table><thead><tr><th>Denomination</th><th>Quantity</th><th>Value</th></tr></thead>
    <tbody>{input.policy.denominations.map(face=><tr key={face}><td>{money(face,input.currency)}</td><td><input className="quantity" aria-label={"Quantity of "+money(face,input.currency)} type="text" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={quantities[face]??""} onChange={e=>setQuantities({...quantities,[face]:e.target.value})}/></td><td>{extended(face)}</td></tr>)}</tbody></table>
    <div className="actions"><button className="primary">{Object.values(quantities).some(v=>Number(v)>0)?"Confirm cash count":"Confirm empty drawer"}</button>
    {input.count!==null && <button type="button" onClick={()=>act(()=>edit({...input,count:null}))}>Mark as not counted</button>}</div></fieldset></form>;
}
