/**
 * Lightweight analytics events. Pushes to gtag/dataLayer when a Google tag is
 * configured (see GooglePixel.tsx), bootstrapping its queue on direct landings.
 * No personal data is ever sent — only product/commerce identifiers.
 */
import { ensureGtag, sendMetaEvent, trackingAllowed } from "./tracking-runtime";

type Params = Record<string, string | number | boolean | undefined | null | object>;

/** GA4 event name -> Meta (Facebook) standard event name. */
const META_EVENTS: Record<string, string> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  purchase: "Purchase",
  search: "Search",
  add_to_wishlist: "AddToWishlist",
  view_item_list: "ViewCategory",
};

/** Convert a GA4-style payload into Meta Pixel parameters. */
function toMetaParams(params: Params) {
  const items = Array.isArray((params as { items?: unknown }).items)
    ? (params as { items: Array<Record<string, unknown>> }).items
    : [];
  const out: Record<string, unknown> = {};
  if (items.length) {
    out.content_type = "product";
    out.content_ids = items.map((i) => i.item_id).filter(Boolean);
    out.contents = items.map((i) => ({
      id: i.item_id,
      quantity: i.quantity ?? 1,
      item_price: i.price,
    }));
    if (items[0]?.item_name) out.content_name = items[0].item_name;
  }
  if (params.value != null) out.value = params.value;
  out.currency = (params.currency as string) ?? CURRENCY;
  if (params.search_term) out.search_string = params.search_term;
  return out;
}

/**
 * Short-window duplicate guard: the same event with the same payload fired
 * twice within 800ms (double mount, re-render, double click) is dropped once.
 */
const recentEvents = new Map<string, number>();
function isDuplicate(key: string) {
  const now = Date.now();
  for (const [k, t] of recentEvents) if (now - t > 5000) recentEvents.delete(k);
  const last = recentEvents.get(key);
  recentEvents.set(key, now);
  return last != null && now - last < 800;
}

export function track(event: string, params: Params = {}) {
  if (!trackingAllowed()) return;
  ensureGtag();
  const w = window as unknown as {
    gtag?: (...a: unknown[]) => void;
    dataLayer?: unknown[];
    fbq?: (...a: unknown[]) => void;
  };
  const clean: Params = {};
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) clean[k] = v;

  let key: string;
  try {
    key = `${event}|${JSON.stringify(clean)}`;
  } catch {
    key = event;
  }
  if (isDuplicate(key)) return;

  try {
    // GA4 (gtag.js) — direct event.
    if (typeof w.gtag === "function") w.gtag("event", event, clean);
    // Google Tag Manager — always push a GTM-friendly event so container
    // triggers can fire. `sent_to_ga4` / `sent_to_meta` let GTM tags avoid
    // double counting events the app already sent directly.
    if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({
        event,
        ...clean,
        sent_to_ga4: typeof w.gtag === "function",
        sent_to_meta: !!META_EVENTS[event],
      });
    }
  } catch {
    /* analytics must never break the store */
  }

  try {
    const metaEvent = META_EVENTS[event];
    if (metaEvent) {
      // Deduplication: use the order's transaction_id as Meta eventID so the
      // same purchase never counts twice (browser + retries + future CAPI).
      const eventID = clean.transaction_id != null ? String(clean.transaction_id) : undefined;
      sendMetaEvent("track", metaEvent, toMetaParams(clean), eventID ? { eventID } : undefined);
    }
  } catch {
    /* analytics must never break the store */
  }
}

export const CURRENCY = "DZD";

export function itemPayload(p: {
  id: string;
  name: string;
  price: number;
  brand?: string | null;
  category?: string | null;
  variant?: string | null;
  quantity?: number;
}) {
  return {
    item_id: p.id,
    item_name: p.name,
    price: p.price,
    item_brand: p.brand ?? undefined,
    item_category: p.category ?? undefined,
    item_variant: p.variant ?? undefined,
    quantity: p.quantity ?? 1,
  };
}

/**
 * Global WhatsApp click tracking: any anchor pointing at wa.me / WhatsApp
 * fires a `whatsapp_click` event (GA4 via gtag + dataLayer for GTM).
 * Returns a cleanup function.
 */
export function initWhatsAppClickTracking() {
  if (typeof document === "undefined") return () => {};
  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute("href") ?? "";
    if (!/wa\.me|api\.whatsapp\.com|whatsapp:\/\//i.test(href)) return;
    track("whatsapp_click", {
      link_url: href.split("?")[0],
      link_text: (a.textContent ?? "").trim().slice(0, 80) || undefined,
      page_path: window.location.pathname,
    });
  };
  document.addEventListener("click", onClick, { capture: true });
  return () => document.removeEventListener("click", onClick, { capture: true });
}
