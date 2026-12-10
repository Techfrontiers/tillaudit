"use client";
import { Store, Coffee, Fuel, Plus } from "lucide-react";
import { industryPresets, newShift } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
const icons = [Store,Coffee,Fuel];
export function PresetBar() {
  const { select, start, record } = useShift();
  return <section className="presets"><div className="section-heading"><h2>Shift presets</h2><button onClick={()=>start()}><Plus size={15}/>Start New Shift</button></div>
    <div className="preset-grid">{industryPresets.map((p,i)=>{const Icon=icons[i]!; return <button key={p.id} onClick={()=>select(newShift(p.seed,"sample"))}><Icon size={20}/>{p.label}</button>;})}</div>
    {record.source==="sample" && <p className="notice">Sample shift · Changes here stay separate from your shifts.</p>}</section>;
}
