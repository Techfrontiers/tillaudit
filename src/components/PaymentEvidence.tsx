"use client";
import { absMinor, DomainError, parseMinorUnits } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { decimal } from "./ShiftForm";
import { otherMethods,paymentNames } from "./ui";
export function PaymentEvidence() {
  const {input,edit,act,record} = useShift();
  return <section className="card"><h2>Payment evidence</h2><p>Use independent payment totals. A confirmed zero needs a reference.</p>
  {otherMethods.map(method=>{const obs=input.observed[method]; return <form className="subsection" key={method+JSON.stringify(obs)} onSubmit={e=>{
    e.preventDefault();const data=new FormData(e.currentTarget);
    act(()=>{const amount=parseMinorUnits(String(data.get("amount")),input.currency);
      const refs=String(data.get("refs")).split(",").map(s=>s.trim());
      const receipts=[...input.receipts];
      for(const id of refs){
        if(!receipts.some(r=>r.id===id)) receipts.push({id,label:paymentNames[method]+" evidence",kind:method==="voucher"?"voucher":"batch",amount:absMinor(amount)});
        else if(!obs?.receiptIds.includes(id)) throw new DomainError("Choose a separate payment reference.");
        else if(refs.length===1) {
          const index=receipts.findIndex(r=>r.id===id);
          const receipt=receipts[index]!;
          if(receipt.kind==="batch" || receipt.kind==="voucher") receipts[index]={...receipt,amount:absMinor(amount)};
        }
      }
      edit({...input,receipts,observed:{...input.observed,[method]:{amount,receiptIds:refs}}});});
  }}><fieldset disabled={record.status==="signed_off"}><legend>{paymentNames[method]} · {obs?"Evidence recorded":"Awaiting evidence"}</legend><div className="fields">
    <label>Actual total<input required name="amount" inputMode="decimal" defaultValue={obs?decimal(obs.amount):""}/></label>
    <label>Receipt or batch references<input required name="refs" defaultValue={obs?.receiptIds.join(", ")} placeholder="Receipt reference"/></label></div>
    <div className="actions"><button>Save evidence</button>{obs && <button type="button" onClick={()=>act(()=>edit({...input,observed:{...input.observed,[method]:null}}))}>Mark as unconfirmed</button>}</div></fieldset></form>;})}</section>;
}
