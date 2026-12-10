"use client";
import { useShift } from "./ShiftProvider";
import { PageTitle } from "@/components/ui";
import { PresetBar } from "@/components/PresetBar";
import { ShiftForm } from "@/components/ShiftForm";
import { CashCount } from "@/components/CashCount";
import { PaymentEvidence } from "@/components/PaymentEvidence";
import { PaidOutList } from "@/components/PaidOutList";
import { CloseSummary } from "@/components/CloseSummary";
export default function ClosePage(){
 const {input,record}=useShift();
 return <><PageTitle title="Shift Close" subtitle="Record sales, count your drawer and check each payment method."/><PresetBar/>
 <div className="close-grid"><div className="stack" key={record.id}>
 <ShiftForm key={JSON.stringify([input.openedAt,input.closedAt,input.tillRef,input.openingFloat,input.grossSales,input.netRevenue,input.tax,input.expected])}/><CashCount key={JSON.stringify(input.count)}/><PaymentEvidence/><PaidOutList/>
 </div><CloseSummary/></div></>;
}
