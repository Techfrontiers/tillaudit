"use client";
import { useRef,useState } from "react";
import { exportBackupV1 } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { downloadFile,prepareRestore } from "@/app/history-store";
export function BackupControls(){
 const {history,act,restore,ready}=useShift();const [pending,setPending]=useState<ReturnType<typeof prepareRestore>|null>(null);
 const picker=useRef<HTMLInputElement>(null);
 return <section className="card"><h2>Backup and restore</h2><p>Back up your personal shifts to a file on this device.</p>
 <div className="actions"><button disabled={!ready} onClick={()=>act(()=>downloadFile(exportBackupV1(history,new Date().toISOString()),"tillaudit-shifts.json","application/json"))}>Back up shifts</button>
 <button onClick={()=>picker.current?.click()}>Restore shifts</button></div><input type="file" hidden ref={picker} accept=".json,application/json" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value="";setPending(null);if(!file)return;
 try {const text=await file.text();act(()=>setPending(prepareRestore(text)));} catch {act(()=>{throw new Error();});}
 }}/>
 {pending && <div className="notice restore" role="group" aria-label="Confirm replacement"><strong>Replace {pending.count === null ? "unreadable saved history" : pending.count + " saved shifts"} with {pending.shifts.length} shifts from this file?</strong>
 <div className="actions"><button className="primary" onClick={()=>{if(act(()=>restore(pending)))setPending(null);}}>Confirm replacement</button><button onClick={()=>setPending(null)}>Cancel</button></div></div>}</section>;
}
