import { STORE } from "@/config/store";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

const BASE_URL = STORE.url;

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "daily", priority: "1.0" },
          { path: "/shop", changefreq: "daily", priority: "0.9" },
          { path: "/lunettes", changefreq: "weekly", priority: "0.8" },
          { path: "/promo", changefreq: "weekly", priority: "0.8" },
          { path: "/finder", changefreq: "monthly", priority: "0.7" },
          { path: "/about", changefreq: "monthly", priority: "0.6" },
          { path: "/contact", changefreq: "monthly", priority: "0.6" },
          { path: "/faq", changefreq: "monthly", priority: "0.5" },
          { path: "/shipping", changefreq: "monthly", priority: "0.5" },
          { path: "/returns", changefreq: "monthly", priority: "0.5" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
        ];

        try {
          const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
          const key =
            process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
          if (url && key) {
            const sb = createClient(url, key);
            const { data } = await sb
              .from("products")
              .select("slug, gender, updated_at")
              .eq("active", true)
              .order("updated_at", { ascending: false });

            // Gender filters (/shop?gender=*) are noindex and canonicalize to /shop,
            // so they are intentionally not listed here.

            for (const row of data ?? []) {
              const lastmod = row.updated_at
                ? new Date(row.updated_at).toISOString().slice(0, 10)
                : undefined;
              // Only the canonical product URL is listed; /offer/* pages
              // canonicalize to /products/* and must not be submitted.
              entries.push({
                path: `/products/${row.slug}`,
                changefreq: "weekly",
                priority: "0.8",
                lastmod,
              });
            }
          }
        } catch {
          // ignore — return at least the static entries
        }

        const urls = entries
          .map((e) =>
            [
              `  <url>`,
              `    <loc>${BASE_URL}${e.path}</loc>`,
              e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
              e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
              e.priority ? `    <priority>${e.priority}</priority>` : null,
              `  </url>`,
            ]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            // Short cache so product edits surface within minutes
            "Cache-Control": "public, max-age=300, s-maxage=300",
          },
        });
      },
    },
  },
});
