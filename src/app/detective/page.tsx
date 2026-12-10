"use client";
import Link from "next/link";
import { SearchCheck } from "lucide-react";
import { detect,minor } from "@/domain";
import { useShift } from "../ShiftProvider";
import { PageTitle } from "@/components/ui";
import { RemainderBar } from "@/components/RemainderBar";
import { EvidenceCard } from "@/components/EvidenceCard";
export default function DetectivePage(){
 const {input,revision}=useShift(); const report=detect(input,revision.decisions);
 const confirmed=revision.decisions.find(d=>d.action==="confirm");
 const explained=report.cashDifference===null?null:report.candidates.find(c=>c.id===confirmed?.candidateId)?.explained??minor(0);
 return <><PageTitle title="Variance Detective" subtitle="Review possible causes against your drawer count and receipts."/>
 <RemainderBar report={report} explained={explained} currency={input.currency}/><section className="stack">
 {report.candidates.map(c=><EvidenceCard key={input.shiftId+c.id} candidate={c}/>)}
 {!report.candidates.length && <div className="card empty"><SearchCheck/><h2>{report.cashDifference===0?"Drawer balanced":report.cashDifference===null?"Count cash":"No matching evidence"}</h2>
 <p>{report.cashDifference===null?"Confirm your drawer count to review the difference.":report.cashDifference===0?"Your drawer count matches the expected cash.":"Check your receipts and record your review before signing off."}</p></div>}
 <div className="actions"><Link href="/" className="button">Review shift</Link><Link href="/journal/" className="button primary">Review journal</Link></div></section></>;
}
