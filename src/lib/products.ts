import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "./i18n";

export type Product = {
  id: string;
  slug: string;
  name_ar: string;
  name_fr: string;
  name_en: string;
  description_ar: string | null;
  description_fr: string | null;
  description_en: string | null;
  brand: string | null;
  category: string | null;
  gender: "men" | "women" | "unisex";
  price: number;
  compare_at_price: number | null;
  stock: number;
  size_ml: number | null;
  concentration: string | null;
  tags: string[];

  notes_top: string[] | null;
  notes_heart: string[] | null;
  notes_base: string[] | null;
  images: string[];
  featured: boolean;
  active: boolean;
};

export function localizedName(p: Product, lang: Lang) {
  return lang === "ar" ? p.name_ar : lang === "fr" ? p.name_fr : p.name_en;
}
export function localizedDesc(p: Product, lang: Lang) {
  return (
    (lang === "ar" ? p.description_ar : lang === "fr" ? p.description_fr : p.description_en) ?? ""
  );
}

export function useProducts(
  opts?: { featured?: boolean; gender?: string },
  initialData?: Product[],
) {
  return useQuery({
    queryKey: ["products", opts],
    initialData,
    queryFn: async () => {
      let q = supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (opts?.featured) q = q.eq("featured", true);
      if (opts?.gender && opts.gender !== "all") q = q.eq("gender", opts.gender);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as Product[];
    },
  });
}

export function useProduct(slug: string | undefined, initialData?: Product | null) {
  return useQuery({
    queryKey: ["product", slug],
    initialData: initialData ?? undefined,
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Product | null;
    },
  });
}
