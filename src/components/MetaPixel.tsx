import * as React from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ensureFbqStub, flushMetaEvents, sendMetaEvent, trackingAllowed } from "@/lib/tracking-runtime";

/**
 * Meta (Facebook) Pixel loader.
 *
 * The Pixel ID is stored in site_settings.meta_pixel_id and editable from
 * /admin/settings, so the store owner can connect Facebook Ads without a
 * code change. Nothing is loaded when the ID is empty.
 * PageView is re-sent on SPA navigation.
 */
function loadPixel(id: string) {
  if (!trackingAllowed()) return;
  ensureFbqStub();
  const state = window.__isaacMetaPixel!;

  // Another loader (e.g. a Meta Pixel tag inside the GTM container) may have
  // already injected fbevents.js. Loading/initialising it a second time creates
  // a duplicate pixel instance, which makes the SDK's automatic events
  // (SubscribedButtonClick, PageView...) fire twice with the same event ID.
  const alreadyLoaded =
    !!document.getElementById("meta-pixel-src") ||
    !!document.querySelector('script[src*="connect.facebook.net"]');
  if (!alreadyLoaded) {
    const s = document.createElement("script");
    s.id = "meta-pixel-src";
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  // The stub's own filter records the ID; only guard against an instance that
  // a foreign loader created before us.
  if (!state.initializedIds.has(id) && !isPixelInitialized(id)) {
    window.fbq?.("init", id, {}, { agent: "lovable" });
    state.initializedIds.add(id);
  } else {
    state.initializedIds.add(id);
  }
  flushMetaEvents();
}

/** True when the loaded SDK already holds an instance for this pixel ID. */
function isPixelInitialized(id: string): boolean {
  try {
    const getState = (window.fbq as unknown as { getState?: () => unknown })?.getState;
    if (typeof getState !== "function") return false;
    const pixels = (getState.call(window.fbq) as { pixels?: Array<{ id?: string }> })?.pixels;
    return Array.isArray(pixels) && pixels.some((p) => String(p?.id) === id);
  } catch {
    return false;
  }
}

export function MetaPixel() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [pixelId, setPixelId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!trackingAllowed()) return;
    ensureFbqStub();
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from("site_settings")
          .select("meta_pixel_id")
          .eq("id", true)
          .maybeSingle();
        const id =
          (data as { meta_pixel_id?: string | null } | null)?.meta_pixel_id?.trim();
        if (!cancelled && id && trackingAllowed()) {
          setPixelId(id);
          loadPixel(id);
        }
      } catch {
        // No hardcoded fallback: only site_settings selects the pixel.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!pixelId || !trackingAllowed()) return;
    const state = (window.__isaacMetaPixel ??= {
      initializedIds: new Set<string>(),
      lastPageViewPath: null,
    });
    if (state.lastPageViewPath === pathname) return;
    sendMetaEvent("track", "PageView");
    state.lastPageViewPath = pathname;
  }, [pathname, pixelId]);

  return null;
}
