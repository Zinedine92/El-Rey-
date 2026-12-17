import * as React from "react";
import { initWhatsAppClickTracking } from "@/lib/analytics";

/** Mounts the global WhatsApp click listener once (rendered in __root). */
export function WhatsAppClickTracker() {
  React.useEffect(() => initWhatsAppClickTracking(), []);
  return null;
}
