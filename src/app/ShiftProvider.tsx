"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { currentRevision, detect, DomainError, industryPresets, minor, newShift, reviseShift, type CurrencyCode, type ShiftInput, type ShiftRecord } from "@/domain";
import { confirmRestore, prepareRestore, readHistory, writeHistory } from "./history-store";

const faces = {
  USD: [10000,5000,2000,1000,500,100,25,10,5,1],
  THB: [100000,50000,10000,5000,2000,1000,500,200,100,50,25],
  INR: [50000,20000,10000,5000,2000,1000,500,200,100,50],
  EUR: [50000,20000,10000,5000,2000,1000,500,200,100,50,20,10,5,2,1],
};
function blank(currency: CurrencyCode) {
  const now = new Date();
  const seed = industryPresets[0]!.seed;
  const zero = minor(0);
  return newShift({ ...seed, shiftId: "shift-" + crypto.randomUUID(), currency, tillRef: "Counter 1",
    openedAt: new Date(now.getTime()-3600000).toISOString(), closedAt: now.toISOString(),
    openingFloat: zero, grossSales: zero, netRevenue: zero, tax: zero,
    expected: { cash: zero, bank_qr: zero, card: zero, voucher: zero },
    observed: { bank_qr: null, card: null, voucher: null }, count: null, receipts: [], paidOuts: [],
    policy: { ...seed.policy, denominations: faces[currency].map(minor) } });
}
function useWorkspace() {
  const [record, select] = useState(() => newShift(industryPresets[0]!.seed, "sample"));
  const [history, setHistory] = useState<readonly ShiftRecord[]>([]);
  const [warning, setWarning] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  function reload() {
    try {
      const items = readHistory();
      setHistory(items);
      select(items.at(-1) ?? blank("USD"));
      setWarning("");
      setReady(true);
    } catch {
      setReady(false);
      setWarning("Saved shifts could not be opened. Check device storage or restore a backup from Shift History.");
    }
  }
  useEffect(() => { reload(); }, []);
  const revision = currentRevision(record);
  function persist(items: readonly ShiftRecord[]) {
    try { writeHistory(items, history); }
    catch (error) {
      if (error instanceof DomainError) throw error;
      throw new DomainError("Your shifts could not be saved. Check the available space and try again.");
    }
    setHistory(items);
  }
  function act(work: () => void) {
    try { work(); setWarning(""); return true; }
    catch (error) { setWarning(error instanceof DomainError ? error.message : "Check the details and try again."); return false; }
  }
  function save(next: ShiftRecord) {
    detect(currentRevision(next).input, currentRevision(next).decisions);
    if (next.source === "user") {
      if (!ready) throw new DomainError("Open saved shifts before making changes.");
      persist([...history.filter(r => r.id !== next.id), next]);
    }
    select(next);
    setMessage(next.source === "sample" ? "Sample shift updated." : "Shift saved on this device.");
  }
  function edit(input: ShiftInput) {
    const firstSave = record.source === "user" && !history.some(item => item.id === record.id);
    save(firstSave ? newShift(input) : reviseShift(record, input));
  }
  function restore(plan: ReturnType<typeof prepareRestore>) {
    const next = plan.shifts.at(-1) ?? blank("USD");
    confirmRestore(plan);
    setHistory(plan.shifts);
    select(next);
    setReady(true);
    setMessage("Your shifts have been restored.");
  }
  function open(next: ShiftRecord) {
    select(next);
    setMessage("");
    if (ready) setWarning("");
  }
  return { record, revision, input: revision.input, history, select: open, save, edit, act, restore, ready, warning, message, reload,
    start: (currency: CurrencyCode = "USD") => open(blank(currency)) };
}
const Context = createContext<ReturnType<typeof useWorkspace> | null>(null);
export function ShiftProvider({children}: {children: ReactNode}) {
  const state = useWorkspace();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useShift() {
  const state = useContext(Context);
  if (!state) throw new Error("Shift workspace is unavailable.");
  return state;
}
