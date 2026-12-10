"use client";
import { exportJournalCsv,isExportEligible,reconcile } from "@/domain";
import { useShift } from "../ShiftProvider";
import { downloadFile } from "../history-store";
import { JournalTable } from "@/components/JournalTable";
import { ReviewBlockers } from "@/components/ReviewBlockers";
import { PageTitle,money,paymentNames,statuses } from "@/components/ui";
export default function JournalPage(){
 const {input,record,revision,act}=useShift(); const eligible=isExportEligible(record);
 const totals=reconcile(input);
 return <div className={eligible?"handover":"unverified"}><PageTitle title="Accounting Journal" subtitle="Verify the shift and prepare the handover for your bookkeeper."/>
 <div className="stack"><ReviewBlockers key={input.shiftId+revision.number}/><section className="card"><h2>Shift handover</h2>
 <p>{input.tillRef} · {input.currency} · {statuses[record.status]}</p><p>Shift {record.id} · Revision {revision.number}</p><p>{input.openedAt} to {input.closedAt} (UTC)</p>
 <table><thead><tr><th>Payment</th><th>Expected</th><th>Counted</th></tr></thead><tbody>{Object.values(totals.methods).map(m=><tr key={m.method}><td>{paymentNames[m.method]}</td><td>{money(m.expected,input.currency)}</td><td>{m.observed===null?"Awaiting evidence":money(m.observed,input.currency)}</td></tr>)}</tbody></table>
 <p>Original cash difference · <strong>{money(totals.cashDifference,input.currency,true)}</strong></p>{revision.residualReview && <p>Review note · {revision.residualReview.note}</p>}{revision.decisions.filter(d=>d.note).map(d=><p key={d.candidateId}>Evidence review · {d.note} {d.receiptIds.join(", ")}</p>)}</section>
 <JournalTable input={input} revision={revision.number} entry={record.journal}/><div className="actions screen-only">
 <button disabled={!eligible} onClick={()=>act(()=>downloadFile(exportJournalCsv(record),record.id+".csv","text/csv;charset=utf-8"))}>Export CSV</button>
 <button disabled={!eligible} onClick={()=>{if(isExportEligible(record)) window.print();}}>Printable Handover Report</button></div></div></div>;
}
