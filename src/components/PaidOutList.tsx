"use client";
import { DomainError,parseMinorUnits } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { money } from "./ui";
export function PaidOutList(){
  const {input,edit,act,record}=useShift();
  return <section className="card"><h2>Paid-outs</h2>{!input.paidOuts.length && <p>No paid-outs recorded.</p>}
  {input.paidOuts.map(p=><div key={p.id} className="line"><span>{p.receiptId}</span><strong>{money(p.amount,input.currency)}</strong>
    <button disabled={record.status==="signed_off"} onClick={()=>act(()=>edit({...input,paidOuts:input.paidOuts.filter(item=>item.id!==p.id)}))}>Remove</button></div>)}
  <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);
    if(act(()=>{const id=String(data.get("receipt")).trim(),amount=parseMinorUnits(String(data.get("amount")),input.currency);
      const receipt=input.receipts.find(r=>r.id===id);
      if(receipt && (receipt.kind!=="paid_out" || receipt.amount!==amount)) throw new DomainError("Use the reference for a paid-out receipt of the same amount.");
      edit({...input,paidOuts:[...input.paidOuts,{id:crypto.randomUUID(),receiptId:id,amount}],receipts:receipt?input.receipts:[...input.receipts,{id,label:"Paid-out receipt",kind:"paid_out",amount}]});})) form.reset();
  }}><fieldset disabled={record.status==="signed_off"}><div className="fields"><label>Receipt reference<input name="receipt" required/></label><label>Paid-out amount<input name="amount" required inputMode="decimal"/></label></div><button>Add paid-out</button></fieldset></form></section>;
}
