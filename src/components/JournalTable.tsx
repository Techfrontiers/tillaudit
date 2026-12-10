import { sumMinor, validateJournal, type JournalEntry, type ShiftInput } from "@/domain";
import { CheckCircle2 } from "lucide-react";
import { money } from "./ui";
export function JournalTable({entry,input,revision}:{entry:JournalEntry|null;input:ShiftInput;revision:number}){
 if(!entry || !validateJournal(entry,input,revision).ok) return <section className="card"><h2>Journal entries</h2><p>Verify the shift to view its journal.</p></section>;
 const total=(side:"debit"|"credit")=>sumMinor(entry.lines.filter(l=>l.side===side).map(l=>l.amount));
 return <section className="card"><div className="section-heading"><h2>Journal entries</h2><span className="success"><CheckCircle2 size={16}/>Balanced</span></div>
 <table><thead><tr><th>Account</th><th>Dr.</th><th>Cr.</th></tr></thead><tbody>{entry.lines.map(l=><tr key={l.account}><td>{l.account}</td>
 <td>{l.side==="debit"?money(l.amount,input.currency):"—"}</td><td>{l.side==="credit"?money(l.amount,input.currency):"—"}</td></tr>)}</tbody>
 <tfoot><tr><th>Total</th><td>{money(total("debit"),input.currency)}</td><td>{money(total("credit"),input.currency)}</td></tr></tfoot></table></section>;
}
