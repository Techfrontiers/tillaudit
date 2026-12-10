import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { currentRevision, exportBackupV1, industryPresets, newShift, parseAndValidateBackupV1,
  reconcile, sampleShifts, validateShiftInput, assertShiftRecord, type ShiftRecord } from "@/domain";
import HistoryPage from "@/app/history/page";
import { at, variance } from "./fixtures";

const capture=vi.hoisted(()=>({history:[] as ShiftRecord[], trends:[] as {source:string;items:readonly ShiftRecord[]}[]}));
vi.mock("@/app/ShiftProvider",()=>({useShift:()=>({history:capture.history,input:currentRevision(capture.history[0]!).input})}));
vi.mock("@/components/VarianceTrend",()=>({VarianceTrend:(props:typeof capture.trends[number])=>{
  capture.trends.push(props);
  return null;
}}));
afterEach(()=>vi.unstubAllGlobals());

it("T54 validates three industry presets and five distinct sample closes", () => {
  expect(industryPresets.map(p=>[p.id,p.label])).toEqual([
    ["retail","Mini-Mart & Retail"],["cafe","Cafe & Restaurant"],["station","Fuel & EV Station"],
  ]);
  for(const p of industryPresets) expect(validateShiftInput(p.seed).ok).toBe(true);
  expect(sampleShifts.map(s=>s.status)).toEqual(["draft","in_review","verified","verified","signed_off"]);
  expect(sampleShifts.map(s=>currentRevision(s).input.currency)).toEqual(["USD","THB","USD","INR","EUR"]);
  expect(sampleShifts.map(s=>reconcile(currentRevision(s).input).cashDifference)).toEqual([null,-500,-200,200,0]);
  expect(new Set(sampleShifts.map(s=>s.id)).size).toBe(5);
  for(const s of sampleShifts) {
    expect(s.source).toBe("sample");
    expect(()=>assertShiftRecord(s)).not.toThrow();
  }
});
it("T54 keeps sample rows and trends separate from the personal close and backup", () => {
  vi.stubGlobal("React",React);
  const user=newShift({...variance(10),tillRef:"Personal till"});
  capture.history=[user];
  capture.trends=[];
  const html=renderToStaticMarkup(React.createElement(HistoryPage));
  expect(html.match(/class="history-row"/g)).toHaveLength(6);
  expect(html.split("Sample shifts</h2>")[1]).not.toContain("Personal till");
  expect(capture.trends.filter(t=>t.source==="Your shifts").flatMap(t=>t.items)).toEqual([user]);
  expect(capture.trends.filter(t=>t.source==="Sample shifts").flatMap(t=>t.items).map(s=>s.id).sort())
    .toEqual(sampleShifts.map(s=>s.id).sort());
  expect(()=>exportBackupV1([user,...sampleShifts],at)).toThrow();
  expect(parseAndValidateBackupV1(exportBackupV1([user],at))).toMatchObject({ok:true,value:{shifts:[user]}});
});
