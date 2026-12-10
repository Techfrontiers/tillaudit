"use client";
import { useState } from "react";
import { absMinor, DomainError, parseMinorUnits, type NonCash, type ShiftInput } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { decimal } from "./ShiftForm";
import { otherMethods,paymentNames } from "./ui";
export function updatePayment(input: ShiftInput, method: NonCash, data: FormData): ShiftInput {
  const amount = parseMinorUnits(String(data.get("amount")), input.currency);
  const refs = String(data.get("refs")).split(",").map(s => s.trim());
  const receipts = [...input.receipts];
  for (const id of refs) {
    const index = receipts.findIndex(r => r.id === id);
    const existing = receipts[index];
    const kind = method === "voucher" ? "voucher" : "batch";
    const shared = otherMethods.some(m => m !== method && input.observed[m]?.receiptIds.includes(id));
    const previouslyLinked = input.observed[method]?.receiptIds.includes(id);
    if (shared || (existing && !previouslyLinked && existing.kind !== kind)) {
      throw new DomainError("Choose a separate payment reference.");
    }
    if (refs.length > 1 && existing) continue;
    const magnitude = refs.length === 1 ? absMinor(amount) : parseMinorUnits(String(data.get("receipt-" + id)), input.currency);
    if (!existing) receipts.push({id,label:paymentNames[method]+" evidence",kind,amount:magnitude});
    else if (existing.kind === kind) receipts[index] = {...existing,amount:magnitude};
  }
  return {...input,receipts,observed:{...input.observed,[method]:{amount,receiptIds:refs}}};
}

function PaymentForm({method}:{method: NonCash}) {
  const {input,edit,act,record} = useShift();
  const obs = input.observed[method];
  const [references,setReferences] = useState(obs?.receiptIds.join(", ") ?? "");
  const ids = [...new Set(references.split(",").map(id => id.trim()).filter(Boolean))];
  return <form className="subsection" onSubmit={e=>{
    e.preventDefault();const data=new FormData(e.currentTarget);
    act(()=>edit(updatePayment(input,method,data)));
  }}><fieldset disabled={record.status==="signed_off"}><legend>{paymentNames[method]} · {obs?"Evidence recorded":"Awaiting evidence"}</legend><div className="fields">
    <label>Actual total<input required name="amount" inputMode="decimal" defaultValue={obs?decimal(obs.amount):""}/></label>
    <label>Receipt or batch references<input required name="refs" value={references} onChange={e=>setReferences(e.target.value)} placeholder="Receipt reference"/></label>
    {ids.length > 1 && ids.filter(id=>!input.receipts.some(r=>r.id===id)).map(id=><label key={id}>Receipt amount · {id}<input required name={"receipt-"+id} inputMode="decimal"/></label>)}</div>
    <div className="actions"><button>Save evidence</button>{obs && <button type="button" onClick={()=>act(()=>edit({...input,observed:{...input.observed,[method]:null}}))}>Mark as unconfirmed</button>}</div></fieldset></form>;
}
export function PaymentEvidence() {
  const {input} = useShift();
  return <section className="card"><h2>Payment evidence</h2><p>Use independent payment totals. A confirmed zero needs a reference.</p>
    {otherMethods.map(method=><PaymentForm key={method+JSON.stringify(input.observed[method])} method={method}/>)}</section>;
}
