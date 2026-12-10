"use client";
import { useState } from "react";
import { applyDecision, type VarianceCandidate } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { money,paymentNames } from "./ui";
const titles={transposition:"Transposed digits",tender:"Payment recorded under another method",receipt:"Missing or duplicate receipt",float:"Opening float error",rounding:"Rounding or denomination count"};
const steps={transposition:"Compare the two amounts and correct the recorded digits.",tender:"Compare the payment slip with the till payment method.",receipt:"Check the number of entries against the original receipt.",float:"Compare the opening count with the handover sheet.",rounding:"Check the cash rounding or recount the denomination."};
const operandNames:Record<string,string>={recorded:"Recorded",source:"Source",cash:"Cash difference",other:"Payment difference",amount:"Receipt amount",multiplier:"Occurrences",openingFloat:"Opening float",change:"Correction",difference:"Drawer difference",original:"Original",rounded:"Rounded",increment:"Rounding increment",face:"Denomination"};
export function EvidenceCard({candidate:c}:{candidate:VarianceCandidate}){
 const {record,input,revision,act,save}=useShift();
 const [note,setNote]=useState("");const [ref,setRef]=useState(c.receiptIds[0]??"");
 const decision=revision.decisions.find(d=>d.candidateId===c.id);
 const detail=c.rule==="tender"?paymentNames[c.variant as keyof typeof paymentNames]:c.rule==="float"?c.id.split(":").slice(1).join(" "):c.variant;
 return <article className="card"><div className="section-heading"><h2>{titles[c.rule]}</h2>{decision && <span className="pill">{decision.action==="confirm"?"Confirmed":"Ruled out"}</span>}</div>
 <p>{detail.replaceAll("_"," ")} · {steps[c.rule]}</p><dl className="details">{Object.entries(c.operands).map(([k,v])=><div key={k}><dt>{operandNames[k]??k}</dt><dd>{k==="multiplier"?v:money(v,input.currency)}</dd></div>)}
 <div><dt>Remaining difference</dt><dd>{money(c.residual,input.currency,true)}</dd></div></dl>
 {c.receiptIds.map(id=><p key={id}>{input.receipts.find(r=>r.id===id)?.label} · {id}</p>)}
 {decision?.note && <p>Review note · {decision.note}</p>}
 <form onSubmit={e=>{e.preventDefault();act(()=>save(applyDecision(record,{candidateId:c.id,action:"confirm",receiptIds:[ref],note})));}}>
 <fieldset disabled={record.status==="signed_off"}><div className="fields"><label>Review note<input required value={note} onChange={e=>setNote(e.target.value)}/></label>
 <label>Supporting reference<select required value={ref} onChange={e=>setRef(e.target.value)}><option value="">Choose a receipt</option>{input.receipts.map(r=><option key={r.id} value={r.id}>{r.label} · {r.id}</option>)}</select></label></div>
 <div className="actions"><button className="primary">Confirm cause</button><button type="button" onClick={()=>act(()=>save(applyDecision(record,{candidateId:c.id,action:"dismiss",receiptIds:[],note}))) }>Rule out</button></div></fieldset></form></article>;
}
