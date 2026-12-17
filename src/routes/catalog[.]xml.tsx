import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

/**
 * Meta Commerce Manager / Google Merchant product feed (RSS 2.0 + g: namespace).
 * Only ACTIVE products are exported. Products with active variants are exported
 * one item per variant (item_group_id = product id) so sizes stay purchasable.
 */

const BASE_URL = "https://isaacparfum.online";
const CURRENCY = "DZD";

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function abs(u: string | null | undefined) {
  if (!u) return "";
  const t = u.trim();
  if (!t) return "";
  if (/^https:\/\//i.test(t)) return t;
  if (/^http:\/\//i.test(t)) return t.replace(/^http:/i, "https:");
  return `${BASE_URL}${t.startsWith("/") ? "" : "/"}${t}`;
}

function clean(s: string | null | undefined, fallback = "") {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t || fallback;
}

type Row = {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string;
  name_ar: string;
  description_fr: string | null;
  description_en: string | null;
  description_ar: string | null;
  brand: string | null;
  category: string | null;
  gender: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  size_ml: number | null;
  images: string[] | null;
};

type Variant = {
  id: string;
  product_id: string;
  size_ml: number;
  label: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  sku: string | null;
  image: string | null;
  active: boolean;
};

const GENDER: Record<string, string> = {
  men: "male",
  women: "female",
  unisex: "unisex",
};

function item(fields: Record<string, string | undefined>, extraImages: string[]) {
  const parts = Object.entries(fields)
    .filter(([, v]) => v != null && v !== "")
    .map(([k, v]) => `      <${k}>${esc(String(v))}</${k}>`);
  for (const img of extraImages.slice(0, 10)) {
    parts.push(`      <g:additional_image_link>${esc(img)}</g:additional_image_link>`);
  }
  return `    <item>\n${parts.join("\n")}\n    </item>`;
}

export const Route = createFileRoute("/catalog.xml")({
  server: {
    handlers: {
      GET: async () => {
        const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
        const key =
          process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

        const items: string[] = [];

        if (url && key) {
          const sb = createClient(url, key);
          const [{ data: products }, { data: variants }] = await Promise.all([
            sb
              .from("products")
              .select(
                "id, slug, name_fr, name_en, name_ar, description_fr, description_en, description_ar, brand, category, gender, price, compare_at_price, stock, size_ml, images",
              )
              .eq("active", true)
              .order("created_at", { ascending: false }),
            sb
              .from("product_variants")
              .select(
                "id, product_id, size_ml, label, price, compare_at_price, stock, sku, image, active",
              )
              .eq("active", true),
          ]);

          const byProduct = new Map<string, Variant[]>();
          for (const v of (variants ?? []) as unknown as Variant[]) {
            const list = byProduct.get(v.product_id) ?? [];
            list.push(v);
            byProduct.set(v.product_id, list);
          }

          for (const p of (products ?? []) as unknown as Row[]) {
            const images = (p.images ?? []).map(abs).filter(Boolean);
            const mainImage = images[0];
            if (!mainImage) continue; // Meta rejects items without an image.

            const link = `${BASE_URL}/products/${p.slug}`;
            const title = clean(p.name_fr, clean(p.name_en, p.name_ar));
            const description = clean(
              p.description_fr,
              clean(
                p.description_en,
                clean(
                  p.description_ar,
                  `${title} — parfum disponible chez ISAAC PARADISE DE PARFUM.`,
                ),
              ),
            ).slice(0, 4900);
            const brand = clean(p.brand, "ISAAC PARADISE DE PARFUM");
            const productType = clean(p.category, "Parfums");
            const gender = GENDER[p.gender] ?? "unisex";

            const vs = (byProduct.get(p.id) ?? []).sort((a, b) => a.size_ml - b.size_ml);

            if (vs.length > 0) {
              for (const v of vs) {
                const price = Number(v.price);
                if (!Number.isFinite(price) || price <= 0) continue;
                const sizeLabel = clean(v.label, `${v.size_ml}ml`);
                const vImage = abs(v.image) || mainImage;
                items.push(
                  item(
                    {
                      "g:id": v.sku ? clean(v.sku) : v.id,
                      "g:item_group_id": p.id,
                      "g:title": `${title} — ${sizeLabel}`,
                      "g:description": description,
                      "g:link": link,
                      "g:image_link": vImage,
                      "g:availability": v.stock > 0 ? "in stock" : "out of stock",
                      "g:condition": "new",
                      "g:price": `${price.toFixed(2)} ${CURRENCY}`,
                      "g:sale_price":
                        v.compare_at_price && Number(v.compare_at_price) > price
                          ? `${price.toFixed(2)} ${CURRENCY}`
                          : undefined,
                      "g:brand": brand,
                      "g:product_type": productType,
                      "g:google_product_category": "469",
                      "g:gender": gender,
                      "g:size": sizeLabel,
                      "g:inventory": String(Math.max(0, v.stock)),
                      "g:identifier_exists": "no",
                    },
                    images.filter((i) => i !== vImage),
                  ),
                );
              }
              continue;
            }

            const price = Number(p.price);
            if (!Number.isFinite(price) || price <= 0) continue;
            items.push(
              item(
                {
                  "g:id": p.id,
                  "g:title": title,
                  "g:description": description,
                  "g:link": link,
                  "g:image_link": mainImage,
                  "g:availability": p.stock > 0 ? "in stock" : "out of stock",
                  "g:condition": "new",
                  "g:price": `${price.toFixed(2)} ${CURRENCY}`,
                  "g:brand": brand,
                  "g:product_type": productType,
                  "g:google_product_category": "469",
                  "g:gender": gender,
                  "g:size": p.size_ml ? `${p.size_ml}ml` : undefined,
                  "g:inventory": String(Math.max(0, p.stock)),
                  "g:identifier_exists": "no",
                },
                images.slice(1),
              ),
            );
          }
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>ISAAC PARADISE DE PARFUM — Catalogue</title>
    <link>${BASE_URL}</link>
    <description>Catalogue produits ISAAC PARADISE DE PARFUM (Algérie).</description>
${items.join("\n")}
  </channel>
</rss>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800",
          },
        });
      },
    },
  },
});
