"use client";
import { useState } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { evaluateGates,reconcile,signOffShift,verifyShift } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { money,statuses } from "./ui";
export function ReviewBlockers(){
 const {record,revision,input,act,save}=useShift();
 const [note,setNote]=useState(revision.residualReview?.note??"");
 const diff=reconcile(input).cashDifference;
 const blockers=evaluateGates(revision);
 return <section className="card screen-only"><div className="section-heading"><h2>Shift review</h2><span className="pill">{statuses[record.status]}</span></div>
 {blockers.length>0 && <><ul className="blockers">{blockers.map(b=><li key={b}><TriangleAlert size={16}/>{b}</li>)}</ul><Link href="/">Review shift</Link></>}
 {record.status==="verified"?<button className="primary" onClick={()=>act(()=>save(signOffShift(record,new Date().toISOString())))}>Sign off shift</button>:record.status==="signed_off"?<p>Signed off at {record.signedAt}.</p>:
 <form onSubmit={e=>{e.preventDefault();act(()=>save(verifyShift(record,diff?{amount:diff,note}:null)));}}>
 {Boolean(diff) && <label>Acknowledge the original cash difference of {money(diff,input.currency,true)}<textarea required value={note} onChange={e=>setNote(e.target.value)} placeholder="Record your review of this amount"/></label>}
 <button className="primary">Verify shift</button></form>}</section>;
}
