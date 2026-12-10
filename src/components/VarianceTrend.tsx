import { currentRevision,reconcile,type CurrencyCode,type ShiftRecord } from "@/domain";
import { money } from "./ui";
export function VarianceTrend({items,currency,source}:{items:readonly ShiftRecord[];currency:CurrencyCode;source:string}){
 const points=items.map(s=>{const input=currentRevision(s).input;return {id:s.id,at:input.closedAt,time:Date.parse(input.closedAt),value:reconcile(input).cashDifference};})
 .filter(p=>p.value!==null).sort((a,b)=>a.time-b.time);
 const min=points[0]?.time??0,max=points.at(-1)?.time??min;
 const scale=Math.max(1,...points.map(p=>Math.abs(p.value!)));
 const coords=points.map(p=>({x:min===max?300:80+445*(p.time-min)/(max-min),y:76-52*p.value!/scale}));
 return <section className="card"><div className="section-heading"><h2>Cash variance trend</h2><span className="pill">{currency}</span></div><p>{source} · By shift closing time</p>
 {!points.length?<p>No counted shifts in this selection.</p>:<><svg className="trend" viewBox="0 0 600 175" role="img" aria-label={"Cash differences for "+source+" in "+currency}>
 <line x1="60" x2="550" y1="76" y2="76" stroke="#9eaec0" strokeDasharray="5 4"/><text x="42" y="81">0</text>
 <polyline points={coords.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#37368A" strokeWidth="2.5"/>
 {coords.map((p,i)=><circle key={points[i]!.id} cx={p.x} cy={p.y} r="5" fill="#006C68"><title>{money(points[i]!.value,currency,true)}</title></circle>)}
 <text x="60" y="158">{points[0]!.at.slice(0,10)}</text>{min!==max && <text x="550" y="158" textAnchor="end">{points.at(-1)!.at.slice(0,10)}</text>}</svg>
 <details><summary>View trend data</summary><table><thead><tr><th>Closed (UTC)</th><th>Cash difference</th></tr></thead><tbody>{points.map(p=><tr key={p.id}><td>{p.at}</td><td>{money(p.value,currency,true)}</td></tr>)}</tbody></table></details></>}</section>;
}
