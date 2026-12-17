import { STORE } from "@/config/store";
import * as React from "react";
import { ensureGtag, ensureFbqStub, trackingAllowed } from "@/lib/tracking-runtime";

/**
 * Google Tag Manager (GTM) — container id from src/config/store.ts.
 *
 * Loaded once on every page (component is mounted globally in __root).
 * Injects the GTM container script. Page-view tracking on SPA route
 * changes is handled by the gtag-based GooglePixel component; GTM only
 * needs the container script loaded once.
 */
const GTM_CONTAINER_ID = STORE.gtmId;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

function loadGtm(id: string) {
  if (!id || !trackingAllowed()) return;
  ensureGtag();
  ensureFbqStub();
  if (document.getElementById("gtm-container")) return;

  if (typeof window !== "undefined") {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  }

  const s = document.createElement("script");
  s.id = "gtm-container";
  s.async = true;
  const dl = "dataLayer" !== "dataLayer" ? "&l=dataLayer" : "";
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}${dl}`;
  const f = document.getElementsByTagName("script")[0];
  f.parentNode?.insertBefore(s, f);
}

export function GoogleTagManager() {
  React.useEffect(() => {
    loadGtm(GTM_CONTAINER_ID);
  }, []);

  return null;
}
