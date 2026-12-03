"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

function getOrCreateSessionHash(): string {
  try {
    const key = "nf_visitor_session";
    let val = sessionStorage.getItem(key);
    if (!val) {
      val = `s_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
      sessionStorage.setItem(key, val);
    }
    return val;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

function detectDevice(): "desktop" | "tablet" | "mobile" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function AnalyticsTracker({ enabled = true }: { enabled?: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled || !pathname || pathname.startsWith("/admin")) return;
    const payload = {
      path: pathname,
      referrer: document.referrer || null,
      device_type: detectDevice(),
      session_hash: getOrCreateSessionHash(),
    };
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Non-blocking telemetry
    });
  }, [enabled, pathname]);

  return null;
}
