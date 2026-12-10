import { formatMinorUnits, type CurrencyCode, type MinorUnits, type ShiftStatus } from "@/domain";

export const paymentNames = {cash:"Cash", bank_qr:"Bank/QR", card:"Card", voucher:"Reimbursable vouchers"};
export const otherMethods = ["bank_qr","card","voucher"] as const;
export const statuses: Record<ShiftStatus,string> = {draft:"Draft",in_review:"In review",verified:"Verified",signed_off:"Signed Off"};
export function money(value: MinorUnits | null, currency: CurrencyCode, signed=false) {
  return value === null ? "Awaiting count" : (signed && value > 0 ? "+" : "") + formatMinorUnits(value,currency);
}
export function PageTitle({title,subtitle}:{title:string;subtitle:string}) {
  return <header className="page-title"><h1>{title}</h1><p>{subtitle}</p></header>;
}
