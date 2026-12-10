"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletCards, ScanSearch, BookOpen, History, Layers3, CircleDot } from "lucide-react";
import { useShift } from "@/app/ShiftProvider";
import { statuses } from "./ui";
const links = [
  {href:"/",label:"Shift Close",icon:WalletCards}, {href:"/detective/",label:"Variance Detective",icon:ScanSearch},
  {href:"/journal/",label:"Accounting Journal",icon:BookOpen}, {href:"/history/",label:"Shift History",icon:History},
];
export function Navigation() {
  const path = usePathname();
  const { record, input, warning, message, reload, ready } = useShift();
  return <><a className="skip" href="#main">Skip to content</a><aside className="sidebar">
    <div className="brand"><span><Layers3/></span>TillAudit</div><nav aria-label="Workspace">{links.map(({href,label,icon:Icon})=>
      <Link key={href} href={href} aria-current={path.replace(/\/$/,"")===href.replace(/\/$/,"")?"page":undefined}><Icon size={19}/>{label}</Link>)}</nav>
    <div className="sidebar-foot"><CircleDot size={16}/><div><strong>{input.tillRef}</strong><small>{statuses[record.status]} · {input.currency}</small></div></div>
  </aside><div className="topline"><span>Shift workspace</span><small role="status">{message}</small><span className="pill">{record.source==="sample"?"Sample · ":""}{statuses[record.status]}</span></div>
  {warning && <div role="alert" className="global-warning">{warning} {!ready && <button onClick={reload}>Try again</button>}</div>}</>;
}
