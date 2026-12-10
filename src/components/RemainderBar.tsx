import type { CurrencyCode, VarianceReport, MinorUnits } from "@/domain";
import { money } from "./ui";
export function RemainderBar({report,explained,currency}:{report:VarianceReport;explained:MinorUnits|null;currency:CurrencyCode}){
  return <dl className="metrics">{[["Original difference",report.cashDifference],["Explained",explained],["Unexplained",report.unexplained]].map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd>{money(value as MinorUnits|null,currency,true)}</dd></div>)}</dl>;
}
