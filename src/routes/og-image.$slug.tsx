import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

/**
 * Share-sized product image for link previews (WhatsApp, Facebook, Messenger, X).
 * Product photos are multi-MB PNGs; WhatsApp drops previews above ~600KB.
 * This returns the same photo, resized to 1200px wide as WebP (~150KB).
 */
export const Route = createFileRoute("/og-image/$slug")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        if (!url || !key) return new Response("Not found", { status: 404 });
        const sb = createClient(url, key, { auth: { persistSession: false } });
        const { data } = await sb
          .from("products")
          .select("images")
          .eq("slug", params.slug)
          .eq("active", true)
          .maybeSingle();
        const src = (data?.images as string[] | null)?.find(Boolean);
        const marker = "/storage/v1/object/public/";
        if (!src || !src.includes(marker)) return new Response("Not found", { status: 404 });
        const render =
          src.replace(marker, "/storage/v1/render/image/public/") +
          (src.includes("?") ? "&" : "?") +
          "width=1200&quality=80&resize=contain";
        const res = await fetch(render, { headers: { Accept: "image/webp" } });
        if (!res.ok || !res.body) return new Response("Not found", { status: 404 });
        return new Response(res.body, {
          headers: {
            "Content-Type": res.headers.get("content-type") ?? "image/webp",
            "Cache-Control": "public, max-age=3600, s-maxage=86400",
          },
        });
      },
    },
  },
});
