"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";

/** Records the visit's first landing page once per tab session (see lib/attribution). */
export function AttributionCapture() {
  useEffect(() => captureAttribution(), []);
  return null;
}
