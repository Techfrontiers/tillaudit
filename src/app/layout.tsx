import type { Metadata } from "next";
import "./globals.css";
import { ShiftProvider } from "./ShiftProvider";
import { Navigation } from "@/components/Navigation";
import { OfflineAccess } from "@/components/OfflineAccess";
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#37368A"/><path d="M7 10h18v4h-7v11h-4V14H7z" fill="white"/></svg>';
export const metadata: Metadata = {
  title: "TillAudit | Shift workspace",
  description: "Count your till and review each shift.",
  icons: { icon: "data:image/svg+xml," + encodeURIComponent(icon) },
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body className="tabular-nums"><OfflineAccess/><ShiftProvider><Navigation/><main id="main">{children}</main></ShiftProvider></body></html>;
}
