"use client";
import { useEffect } from "react";
export function OfflineAccess() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
      navigator.serviceWorker.register(base + "/offline-worker.js").catch(() => {
        // The current page remains usable when this browser disables offline storage.
      });
    }
  }, []);
  return null;
}
