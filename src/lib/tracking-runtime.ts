import { STORE } from "@/config/store";
/** Shared browser bootstrap: configure before commerce effects can emit events. */
export const GA_MEASUREMENT_ID = STORE.gaId;

type Fbq = ((...args: unknown[]) => void) & {
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: unknown;
  callMethod?: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Fbq;
    _fbq?: unknown;
    __storeGaConfigured?: boolean;
    __storeLastGaPage?: string;
    __storeTrackingDocumentAdmin?: boolean;
    __storeMetaPixel?: {
      initializedIds: Set<string>;
      lastPageViewPath: string | null;
      lastEvents?: Map<string, number>;
      pendingEvents?: unknown[][];
    };
  }
}

export function isAdminPath(path: string) {
  return path === "/admin" || path.startsWith("/admin/");
}

export function trackingAllowed() {
  if (typeof window === "undefined") return false;
  window.__storeTrackingDocumentAdmin ??= isAdminPath(window.location.pathname);
  return !isAdminPath(window.location.pathname);
}

/** Lifetime guard for offer events; independent of re-renders and variant changes. */
export function createEventOnceGuard() {
  const seen = new Set<string>();
  return (event: string, productId: string) => {
    const key = `${event}|${productId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}

export function ensureGtag() {
  if (!trackingAllowed()) return;
  window.dataLayer ??= [];
  window.gtag ??= function () {
    window.dataLayer!.push(arguments);
  };
  if (!window.__storeGaConfigured) {
    window.__storeGaConfigured = true;
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID, { send_page_view: false });
  }
  return window.gtag;
}

export function trackPageView(path: string) {
  const gtag = ensureGtag();
  if (!gtag || isAdminPath(path.split("?")[0] ?? path)) return;
  if (window.__storeLastGaPage === path) return;
  window.__storeLastGaPage = path;
  gtag("event", "page_view", { page_path: path });
}

/** Keep commerce events outside the SDK queue until an init precedes them. */
export function ensureFbqStub() {
  if (!trackingAllowed()) return;
  const state = (window.__storeMetaPixel ??= {
    initializedIds: new Set<string>(),
    lastPageViewPath: null,
  });
  if (window.fbq) return state;
  const n: Fbq = function (...args: unknown[]) {
    if (!trackingAllowed()) return;
    if (args[0] === "init") {
      const id = String(args[1] ?? "");
      if (state.initializedIds.has(id)) return;
      state.initializedIds.add(id);
    }
    if (args[0] === "track" || args[0] === "trackCustom") {
      if (!state.initializedIds.size) {
        (state.pendingEvents ??= []).push(args);
        return;
      }
      let key = String(args[1] ?? "");
      try {
        key += `|${JSON.stringify(args[2] ?? null)}|${window.location.pathname}`;
      } catch {
        key += `|${window.location.pathname}`;
      }
      const now = Date.now();
      const seen = (state.lastEvents ??= new Map<string, number>());
      for (const [k, t] of seen) if (now - t > 10000) seen.delete(k);
      const last = seen.get(key);
      seen.set(key, now);
      if (last != null && now - last < 2000) return;
    }
    if (n.callMethod) n.callMethod.apply(n, args);
    else n.queue!.push(args);
    if (args[0] === "init") flushMetaEvents();
  };
  n.push = n;
  n.loaded = true;
  n.version = "2.0";
  n.queue = [];
  window.fbq = n;
  window._fbq = n;
  return state;
}

export function flushMetaEvents() {
  if (!trackingAllowed()) return;
  const state = window.__storeMetaPixel;
  if (!state?.initializedIds.size || !window.fbq) return;
  const pending = state.pendingEvents?.splice(0) ?? [];
  for (const args of pending) window.fbq(...args);
}

export function sendMetaEvent(...args: unknown[]) {
  const state = ensureFbqStub();
  if (!state) return;
  if (!state.initializedIds.size) {
    (state.pendingEvents ??= []).push(args);
  } else {
    window.fbq?.(...args);
  }
}