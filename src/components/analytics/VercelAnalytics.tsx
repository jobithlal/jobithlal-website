"use client";

import { Analytics } from "@vercel/analytics/next";

/** Vercel Web Analytics for the public site; admin pages are not counted. */
export function VercelAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const path = new URL(event.url).pathname;
        return path === "/admin" || path.startsWith("/admin/") ? null : event;
      }}
    />
  );
}
