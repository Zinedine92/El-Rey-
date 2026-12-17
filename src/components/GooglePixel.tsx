import * as React from "react";
import { useRouterState } from "@tanstack/react-router";
import { GA_MEASUREMENT_ID, ensureGtag, trackPageView, trackingAllowed } from "@/lib/tracking-runtime";

/**
 * Google Analytics 4 (gtag.js) — measurement ID from src/config/store.ts.
 *
 * Loaded once on every page (component is mounted globally in __root).
 * Sends a page_view event on client-side route changes so SPA navigation
 * is tracked in GA4. The gtag scripts are injected only once (id guard)
 * to prevent duplicates.
 */
function loadGtag(id: string) {
  if (!trackingAllowed()) return;
  ensureGtag();
  if (document.getElementById("gtag-src")) return;

  const s1 = document.createElement("script");
  s1.id = "gtag-src";
  s1.async = true;
  s1.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s1);

}

export function GooglePixel() {
  // Track the current path so we can fire page_view on SPA route changes.
  const path = useRouterState({ select: (s) => s.location.href });

  React.useEffect(() => {
    if (GA_MEASUREMENT_ID) loadGtag(GA_MEASUREMENT_ID);
  }, []);

  React.useEffect(() => {
    // Exactly one app-owned view on landing and each subsequent navigation.
    trackPageView(path);
  }, [path]);

  return null;
}
