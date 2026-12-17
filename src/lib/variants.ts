import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "./i18n";

/**
 * Product size variants (10ml, 20ml, 30ml, 50ml, 100ml, or any custom size).
 * Products without variants keep working exactly as before, using the
 * product-level price / stock.
 */
export type ProductVariant = {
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
  sort_order: number;
};

/** Sizes offered by default in the admin panel — extendable at any time. */
export const DEFAULT_SIZES = [10, 20, 30, 50, 100];

export function variantLabel(v: Pick<ProductVariant, "size_ml" | "label">, lang: Lang) {
  if (v.label && v.label.trim()) return v.label.trim();
  return lang === "ar" ? `${v.size_ml} مل` : `${v.size_ml} ml`;
}

export function sortVariants<T extends { sort_order?: number; size_ml: number }>(list: T[]): T[] {
  return [...list].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.size_ml - b.size_ml,
  );
}

export function isVariantAvailable(v: Pick<ProductVariant, "active" | "stock">) {
  return v.active && v.stock > 0;
}

/** Cheapest available variant (falls back to the cheapest one overall). */
export function defaultVariant(list: ProductVariant[]): ProductVariant | null {
  const sorted = sortVariants(list);
  return sorted.find(isVariantAvailable) ?? sorted[0] ?? null;
}

/** Price shown on cards/listing when a product has variants. */
export function variantPriceRange(list: ProductVariant[]): { min: number; max: number } | null {
  const prices = list.filter((v) => v.active).map((v) => Number(v.price));
  if (prices.length === 0) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

const SELECT =
  "id,product_id,size_ml,label,price,compare_at_price,stock,sku,image,active,sort_order";

function normalize(rows: any[]): ProductVariant[] {
  return sortVariants(
    (rows ?? []).map((r) => ({
      ...r,
      price: Number(r.price),
      compare_at_price: r.compare_at_price == null ? null : Number(r.compare_at_price),
      stock: Number(r.stock ?? 0),
    })),
  ) as ProductVariant[];
}

/** Public (storefront) variants of one product — active only. */
export function useProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: ["product-variants", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants" as any)
        .select(SELECT)
        .eq("product_id", productId!)
        .eq("active", true);
      if (error) throw error;
      return normalize(data as any[]);
    },
  });
}

/** All variants (admin) grouped by product id. */
export function useAllVariants() {
  return useQuery({
    queryKey: ["all-variants"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_variants" as any).select(SELECT);
      if (error) throw error;
      const list = normalize(data as any[]);
      const byProduct = new Map<string, ProductVariant[]>();
      for (const v of list) {
        const arr = byProduct.get(v.product_id) ?? [];
        arr.push(v);
        byProduct.set(v.product_id, arr);
      }
      for (const [k, arr] of byProduct) byProduct.set(k, sortVariants(arr));
      return byProduct;
    },
  });
}
