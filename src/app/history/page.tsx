"use client";
import { useState } from "react";
import { currencies,currentRevision,sampleShifts,type CurrencyCode } from "@/domain";
import { useShift } from "../ShiftProvider";
import { HistoryList } from "@/components/HistoryList";
import { VarianceTrend } from "@/components/VarianceTrend";
import { BackupControls } from "@/components/BackupControls";
import { PageTitle } from "@/components/ui";
export default function HistoryPage(){
 const {history,input}=useShift();
 const [source,setSource]=useState("All sources");const [currency,setCurrency]=useState<CurrencyCode|"All currencies">("All currencies");
 const groups=[{name:"Your shifts",items:history},{name:"Sample shifts",items:sampleShifts}].filter(g=>source==="All sources"||source===g.name);
 return <><PageTitle title="Shift History" subtitle="Reopen a close, follow cash differences or back up your shifts."/><div className="stack">
 <div className="card fields"><label>Source<select value={source} onChange={e=>setSource(e.target.value)}>{["All sources","Your shifts","Sample shifts"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value as typeof currency)}>{["All currencies",...currencies].map(c=><option key={c}>{c}</option>)}</select></label></div>
 {groups.map(g=>{const items=g.items.filter(s=>currency==="All currencies"||currency===currentRevision(s).input.currency);
 const codes=currency==="All currencies"?Array.from(new Set(items.map(s=>currentRevision(s).input.currency))):[currency];
 return <div className="stack" key={g.name}><HistoryList items={items} personal={g.name==="Your shifts"}/>
 {(codes.length?codes:[input.currency]).map(c=><VarianceTrend key={c} source={g.name} currency={c} items={items.filter(s=>currentRevision(s).input.currency===c)}/>)}</div>;})}<BackupControls/></div></>;
}
