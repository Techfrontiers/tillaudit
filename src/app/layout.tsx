import type { Metadata } from "next";
import "./globals.css";
import { ShiftProvider } from "./ShiftProvider";
import { Navigation } from "@/components/Navigation";
import { OfflineAccess } from "@/components/OfflineAccess";
export const metadata: Metadata = { title: "TillAudit | Shift workspace", description: "Count your till and review each shift." };
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body className="tabular-nums"><OfflineAccess/><ShiftProvider><Navigation/><main id="main">{children}</main></ShiftProvider></body></html>;
}
