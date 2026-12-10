"use client";
import Link from "next/link";
import { ArrowRight, Wallet, TriangleAlert, Check } from "lucide-react";
import { reconcile } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { money } from "./ui";
export function CloseSummary(){
  const {input}=useShift();
  const r=reconcile(input);
  return <aside className="summary card"><h2><Wallet size={20}/>Drawer summary</h2><dl>
    <div><dt>Expected</dt><dd>{money(r.expectedCash,input.currency)}</dd></div><div><dt>Counted</dt><dd>{money(r.countedCash,input.currency)}</dd></div>
    <div className="difference"><dt>Difference</dt><dd>{money(r.cashDifference,input.currency,true)}</dd></div></dl>
    {r.cashDifference!==null && <p className={r.cashDifference?"notice":"success"}>{r.cashDifference?<TriangleAlert size={16}/>:<Check size={16}/>} {r.cashDifference===0?"Drawer balanced":r.cashDifference<0?"Cash shortage":"Cash overage"}</p>}
    {r.countedCash===null?<a className="button primary" href="#cash-count">Count cash <ArrowRight size={15}/></a>:<Link className="button primary" href="/detective/">Review difference <ArrowRight size={15}/></Link>}</aside>;
}
