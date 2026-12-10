import { readFileSync } from "node:fs";
import { createElement } from "react";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import JournalPage from "@/app/journal/page";
import { currentRevision } from "@/domain";
import { posted, discovery } from "./fixtures";

const label = "<b>Counter & North</b>";
vi.mock("@/app/ShiftProvider",()=>({useShift:()=>{
  const record=posted({...discovery(),tillRef:label});
  const revision=currentRevision(record);
  return {input:revision.input,record,revision};
}}));
afterEach(()=>vi.unstubAllGlobals());
it("renders a till label as text in the printable handover", () => {
  vi.stubGlobal("React",React);
  const html=renderToStaticMarkup(createElement(JournalPage));
  expect(html).toContain("&lt;b&gt;Counter &amp; North&lt;/b&gt;");
  expect(html).not.toContain(label);
});

function againstWhite(hex: string) {
  const [r,g,b] = [0,2,4].map(i=>{
    const channel=parseInt(hex.slice(i,i+2),16)/255;
    return channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4;
  }) as [number,number,number];
  return 1.05/(0.05+0.2126*r+0.7152*g+0.0722*b);
}
it("keeps entry outlines and placeholder text distinguishable on white", () => {
  const css=readFileSync("src/app/globals.css","utf8");
  const border=/input:not\(\[type=file\]\),select,textarea\{[^}]*border:1px solid #([0-9a-f]{6})/.exec(css);
  const hint=/input::placeholder,textarea::placeholder\{color:#([0-9a-f]{6})/.exec(css);
  expect(againstWhite(border![1]!)).toBeGreaterThanOrEqual(3);
  expect(againstWhite(hint![1]!)).toBeGreaterThanOrEqual(4.5);
});
