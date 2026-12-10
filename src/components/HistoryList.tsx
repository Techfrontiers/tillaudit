"use client";
import Link from "next/link";
import { useShift } from "@/app/ShiftProvider";
import { currentRevision, type ShiftRecord } from "@/domain";
import { statuses } from "./ui";
export function HistoryList({items,personal}:{items:readonly ShiftRecord[];personal:boolean}){
 const {select,start,history}=useShift();
 return <section className="card"><h2>{personal?"Your shifts":"Sample shifts"}</h2>
 {!items.length && <p>{personal&&!history.length?"Your saved shifts will appear here.":"No shifts match this currency."}</p>}
 {personal && !history.length && <Link className="button primary" href="/" onClick={()=>start()}>Start a shift</Link>}
 {items.map(s=>{const input=currentRevision(s).input;return <Link className="history-row" key={s.id} href="/" onClick={()=>select(s)}>
 <span><strong>{input.tillRef}</strong><small>{input.closedAt.replace("T"," ")} · {input.currency}</small></span><span className="pill">{statuses[s.status]}</span></Link>;})}</section>;
}
