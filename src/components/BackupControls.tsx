"use client";
import { useRef,useState } from "react";
import { exportBackupV1,type ShiftRecord } from "@/domain";
import { useShift } from "@/app/ShiftProvider";
import { downloadFile,previewBackup } from "@/app/history-store";
export function BackupControls(){
 const {history,act,restore,ready}=useShift();const [pending,setPending]=useState<readonly ShiftRecord[]|null>(null);
 const picker=useRef<HTMLInputElement>(null);
 return <section className="card"><h2>Backup and restore</h2><p>Back up your personal shifts to a file on this device.</p>
 <div className="actions"><button disabled={!ready} onClick={()=>act(()=>downloadFile(exportBackupV1(history,new Date().toISOString()),"tillaudit-shifts.json","application/json"))}>Back up shifts</button>
 <button onClick={()=>picker.current?.click()}>Restore shifts</button></div><input type="file" hidden ref={picker} accept=".json,application/json" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value="";setPending(null);if(!file)return;
 try {const text=await file.text();act(()=>setPending(previewBackup(text)));} catch {act(()=>{throw new Error();});}
 }}/>
 {pending && <div className="notice restore" role="group" aria-label="Confirm replacement"><strong>Replace {history.length} saved shifts with {pending.length} shifts from this file?</strong>
 <div className="actions"><button className="primary" onClick={()=>{if(act(()=>restore(pending)))setPending(null);}}>Confirm replacement</button><button onClick={()=>setPending(null)}>Cancel</button></div></div>}</section>;
}
