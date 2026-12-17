import { createFileRoute, useNavigate, Link, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import * as React from "react";
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, localizedName, type Product } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import { FILTER_TAGS, tagLabel } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";

const searchSchema = z.object({
  gender: z.enum(["all", "men", "women", "unisex"]).optional().default("all"),
  q: z.string().optional().default(""),
  brand: z.string().optional().default(""),
  type: z.string().optional().default(""),
  tag: z.string().optional().default(""),

  min: z.number().optional(),
  max: z.number().optional(),
  sort: z.enum(["best", "new", "price_asc", "price_desc"]).optional().default("best"),
  page: z.number().int().min(1).optional().default(1),
});

const BASE_URL = "https://isaacparfum.online";
export const PER_PAGE = 12;

/** Canonical/paginated URL for a given gender facet + page (no filter noise). */
function shopUrl(gender: string, page: number) {
  const params = new URLSearchParams();
  if (gender && gender !== "all") params.set("gender", gender);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `${BASE_URL}/shop${qs ? `?${qs}` : ""}`;
}

export const Route = createFileRoute("/shop")({
  validateSearch: searchSchema,
  search: {
    middlewares: [
      stripSearchParams({ gender: "all", q: "", brand: "", type: "", tag: "", sort: "best", page: 1 }),
    ],
  },
  loaderDeps: ({ search }) => ({ gender: search.gender }),
  loader: async ({ deps }) => {
    try {
      // Fetch the real product list server-side so crawlers (and the first paint)
      // see products instead of an empty skeleton.
      let q = supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (deps.gender && deps.gender !== "all") q = q.eq("gender", deps.gender);
      const { data, error } = await q;
      if (error) throw error;
      const products = (data ?? []) as unknown as Product[];

      const ogImage =
        products
          .slice()
          .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
          .flatMap((p) => p.images ?? [])
          .find((u) => typeof u === "string" && u.startsWith("https://")) ?? null;

      return { total: products.length, ogImage, products };
    } catch {
      return { total: 0, ogImage: null, products: [] as Product[] };
    }
  },
  head: ({ match, loaderData }) => {
    const search = match.search as z.infer<typeof searchSchema>;
    const page = Math.max(1, Number(search.page) || 1);
    const gender = search.gender ?? "all";
    const total = loaderData?.total ?? 0;
    const ogImage = loaderData?.ogImage ?? null;
    const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

    // Filtered/searched/gender result sets duplicate /shop: keep them out of the index.
    const isFiltered =
      gender !== "all" ||
      !!search.q ||
      !!search.brand ||
      !!search.type ||
      !!search.tag ||
      search.min != null ||
      search.max != null;

    const genderLabel =
      gender === "men"
        ? " homme"
        : gender === "women"
          ? " femme"
          : gender === "unisex"
            ? " unisexe"
            : "";
    const pageSuffix = page > 1 ? ` — page ${page}` : "";
    const title = `Boutique${genderLabel}${pageSuffix} — ISAAC PARADISE DE PARFUM`;
    const description =
      page > 1
        ? `Page ${page} de la collection de parfums ISAAC PARADISE DE PARFUM. Livraison 58 wilayas, paiement à la livraison.`
        : "Découvrez la collection complète de parfums ISAAC PARADISE DE PARFUM : homme, femme, unisexe. Recherche, filtres, livraison 58 wilayas.";

    const canonical = shopUrl("all", isFiltered ? 1 : page);

    const links: Array<Record<string, string>> = [{ rel: "canonical", href: canonical }];
    if (!isFiltered) {
      if (page > 1) links.push({ rel: "prev", href: shopUrl(gender, page - 1) });
      if (page < totalPages) links.push({ rel: "next", href: shopUrl(gender, page + 1) });
    }

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonical },
        { property: "og:type", content: "website" },
        ...(ogImage
          ? [
              { property: "og:image", content: ogImage },
              {
                property: "og:image:alt",
                content: `Parfums ISAAC PARADISE DE PARFUM${genderLabel}`,
              },
            ]
          : []),
        { name: "twitter:card", content: ogImage ? "summary_large_image" : "summary" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        ...(ogImage ? [{ name: "twitter:image", content: ogImage }] : []),
        ...(isFiltered ? [{ name: "robots", content: "noindex, follow" }] : []),
      ],
      links,
    };
  },
  component: ShopPage,
});

function ShopPage() {
  const { lang } = useLang();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });

  // Normalize: empty strings / "all" are NOT filters.
  const gender = search.gender && search.gender !== "all" ? search.gender : undefined;
  const qText = (search.q ?? "").trim().toLowerCase();
  const brandF = (search.brand ?? "").trim();
  const typeF = (search.type ?? "").trim();
  const tagF = (search.tag ?? "").trim();
  const minF = typeof search.min === "number" && !Number.isNaN(search.min) ? search.min : undefined;
  const maxF = typeof search.max === "number" && !Number.isNaN(search.max) ? search.max : undefined;

  const initialProducts = Route.useLoaderData().products;
  const {
    data: products,
    isPending,
    isError,
    refetch,
  } = useProducts({ gender }, initialProducts.length > 0 ? initialProducts : undefined);
  const [open, setOpen] = React.useState(false);

  const setParam = (patch: Partial<z.infer<typeof searchSchema>>) =>
    navigate({ search: (prev: z.infer<typeof searchSchema>) => ({ ...prev, page: 1, ...patch }) });

  // Derive brands & types from product list
  const { brands, types } = React.useMemo(() => {
    const b = new Set<string>();
    const t = new Set<string>();
    (products ?? []).forEach((p) => {
      if (p.brand) b.add(p.brand);
      if (p.category) t.add(p.category);
    });
    return { brands: [...b].sort(), types: [...t].sort() };
  }, [products]);

  const availableTags = React.useMemo(() => {
    const present = new Set<string>();
    (products ?? []).forEach((p) => (p.tags ?? []).forEach((t) => present.add(t)));
    return FILTER_TAGS.filter((t) => present.has(t));
  }, [products]);

  // Filter + sort client-side
  const filtered = React.useMemo(() => {
    let list: Product[] = products ?? [];
    if (qText) {
      list = list.filter((p) => {
        const hay = [
          p.name_ar,
          p.name_fr,
          p.name_en,
          p.brand,
          p.category,
          ...(p.notes_top ?? []),
          ...(p.notes_heart ?? []),
          ...(p.notes_base ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(qText);
      });
    }
    if (brandF) list = list.filter((p) => p.brand === brandF);
    if (typeF) list = list.filter((p) => p.category === typeF);
    if (tagF) list = list.filter((p) => (p.tags ?? []).includes(tagF));
    if (minF != null) list = list.filter((p) => Number(p.price) >= minF);
    if (maxF != null) list = list.filter((p) => Number(p.price) <= maxF);

    const sorted = [...list];
    switch (search.sort) {
      case "best":
        // Safe fallback: "featured" flag when present, otherwise keep DB order (newest first).
        sorted.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
        break;
      case "new":
        // products already ordered by created_at desc from query
        break;
      case "price_asc":
        sorted.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case "price_desc":
        sorted.sort((a, b) => Number(b.price) - Number(a.price));
        break;
    }
    return sorted;
  }, [products, qText, brandF, typeF, tagF, minF, maxF, search.sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const page = Math.min(Math.max(1, Number(search.page) || 1), totalPages);
  const paged = React.useMemo(
    () => filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE),
    [filtered, page],
  );

  const filters: Array<{ key: "all" | "men" | "women" | "unisex"; label: string }> = [
    { key: "all", label: tr("all", lang) },
    { key: "men", label: tr("nav_men", lang) },
    { key: "women", label: tr("nav_women", lang) },
    { key: "unisex", label: tr("nav_unisex", lang) },
  ];

  const hasActive =
    !!qText || !!brandF || !!typeF || !!tagF || minF != null || maxF != null || !!gender;

  return (
    <div className="lux-dark text-ivory">
      <div className="max-w-7xl mx-auto px-6 md:px-8 py-12 md:py-16">
        <div className="text-center mb-10">
          <p className="text-gold-soft text-[11px] uppercase tracking-[0.3em] mb-3">
            {tr("featured", lang)}
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-ivory">{tr("nav_shop", lang)}</h1>
        </div>

        {/* Search bar */}
        <div className="max-w-2xl mx-auto mb-6">
          <div className="relative">
            <Search className="absolute top-1/2 -translate-y-1/2 start-4 size-4 text-ivory/40" />
            <input
              type="search"
              value={search.q}
              onChange={(e) => setParam({ q: e.target.value })}
              placeholder={tr("search_placeholder", lang)}
              className="w-full bg-white/[0.06] text-ivory placeholder:text-ivory/40 border border-gold/25 ps-12 pe-4 py-3.5 text-sm focus:outline-none focus:border-gold transition"
            />
          </div>
        </div>

        {/* Gender chips + sort/filter controls */}
        <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3 mb-4">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setParam({ gender: f.key })}
              className={`px-5 py-2 text-xs uppercase tracking-widest border transition ${
                search.gender === f.key
                  ? "bg-gold text-obsidian border-gold"
                  : "border-gold/25 text-ivory/80 hover:border-gold hover:text-gold"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Catalog tag chips (Parfum arabe, Designer, Niche, Budget, Best Sellers, Nouveautés) */}
        {availableTags.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            {availableTags.map((t) => (
              <button
                key={t}
                onClick={() => setParam({ tag: search.tag === t ? "" : t })}
                className={`px-4 py-1.5 text-[11px] uppercase tracking-widest border transition ${
                  search.tag === t
                    ? "bg-gold/20 text-gold border-gold"
                    : "border-gold/20 text-ivory/70 hover:border-gold hover:text-gold"
                }`}
              >
                {tagLabel(t, lang)}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-widest border border-gold/25 text-ivory/80 hover:border-gold hover:text-gold"
          >
            <SlidersHorizontal className="size-3.5" />
            {tr("filter", lang)}
            {hasActive && <span className="ms-1 size-1.5 rounded-full bg-gold" />}
          </button>

          <div className="flex items-center gap-3">
            <span className="text-[11px] uppercase tracking-widest text-ivory/70">
              {isPending ? "…" : `${filtered.length} ${tr("results_count", lang)}`}
            </span>
            <select
              value={search.sort}
              onChange={(e) => setParam({ sort: e.target.value as any })}
              className="bg-white/[0.06] text-ivory border border-gold/25 px-3 py-2 text-xs uppercase tracking-widest focus:outline-none focus:border-gold"
              aria-label={tr("sort_label", lang)}
            >
              <option value="best">{tr("sort_best", lang)}</option>
              <option value="new">{tr("sort_new", lang)}</option>
              <option value="price_asc">{tr("sort_price_asc", lang)}</option>
              <option value="price_desc">{tr("sort_price_desc", lang)}</option>
            </select>
          </div>
        </div>

        {/* Collapsible advanced filters */}
        {open && (
          <div className="bg-white/[0.04] border border-gold/20 p-5 md:p-6 mb-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
            {brands.length > 0 && (
              <label className="block">
                <span className="block text-[10px] uppercase tracking-widest text-ivory/60 mb-2">
                  {tr("filter_brand", lang)}
                </span>
                <select
                  value={search.brand}
                  onChange={(e) => setParam({ brand: e.target.value })}
                  className="w-full bg-white/[0.06] text-ivory border border-gold/25 px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
                >
                  <option value="">{tr("all", lang)}</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {types.length > 0 && (
              <label className="block">
                <span className="block text-[10px] uppercase tracking-widest text-ivory/60 mb-2">
                  {tr("filter_type", lang)}
                </span>
                <select
                  value={search.type}
                  onChange={(e) => setParam({ type: e.target.value })}
                  className="w-full bg-white/[0.06] text-ivory border border-gold/25 px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
                >
                  <option value="">{tr("all", lang)}</option>
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block">
              <span className="block text-[10px] uppercase tracking-widest text-ivory/60 mb-2">
                {tr("filter_price", lang)} (Min DZD)
              </span>
              <input
                type="number"
                min={0}
                value={search.min ?? ""}
                onChange={(e) =>
                  setParam({ min: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full bg-white/[0.06] text-ivory border border-gold/25 px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] uppercase tracking-widest text-ivory/60 mb-2">
                {tr("filter_price", lang)} (Max DZD)
              </span>
              <input
                type="number"
                min={0}
                value={search.max ?? ""}
                onChange={(e) =>
                  setParam({ max: e.target.value ? Number(e.target.value) : undefined })
                }
                className="w-full bg-white/[0.06] text-ivory border border-gold/25 px-3 py-2.5 text-sm focus:outline-none focus:border-gold"
              />
            </label>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                onClick={() =>
                  navigate({
                    search: {
                      gender: "all",
                      q: "",
                      brand: "",
                      type: "",
                      tag: "",
                      sort: "best",
                      page: 1,
                    },
                  })
                }
                className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-ivory/60 hover:text-gold"
              >
                <X className="size-3.5" />
                {tr("filter_reset", lang)}
              </button>
            </div>
          </div>
        )}

        {isPending ? (
          <div
            className="grid grid-cols-2 lg:grid-cols-3 gap-5 md:gap-12"
            aria-busy="true"
            aria-live="polite"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-white/[0.06] border border-gold/10" />
                <div className="h-3 w-2/3 bg-white/[0.06] mt-4" />
                <div className="h-3 w-1/3 bg-white/[0.06] mt-2" />
              </div>
            ))}
            <span className="sr-only">{tr("loading_products", lang)}</span>
          </div>
        ) : isError ? (
          <div className="text-center py-20">
            <p className="text-ivory/70 mb-5">{tr("error_products", lang)}</p>
            <button
              onClick={() => refetch()}
              className="px-6 py-2.5 text-xs uppercase tracking-widest border border-gold/40 text-gold hover:bg-gold hover:text-obsidian transition"
            >
              {tr("retry", lang)}
            </button>
          </div>
        ) : filtered.length > 0 ? (
          <>
            <h2 className="font-serif text-2xl md:text-3xl text-ivory mb-6">
              {tr("nav_shop", lang)}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-5 md:gap-12">
              {paged.map((p) => (
                <ProductCard key={p.id} product={p} tone="dark" />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex flex-wrap items-center justify-center gap-2"
              >
                <Link
                  to="/shop"
                  search={(prev: any) => ({ ...prev, page: Math.max(1, page - 1) })}
                  aria-label="Previous page"
                  aria-disabled={page === 1}
                  rel="prev"
                  className={`inline-flex items-center gap-1 px-4 py-2 text-xs uppercase tracking-widest border ${
                    page === 1
                      ? "border-gold/10 text-ivory/30 pointer-events-none"
                      : "border-gold/25 text-ivory/80 hover:border-gold hover:text-gold"
                  }`}
                >
                  <ChevronRight className="size-3.5" />
                </Link>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <Link
                    key={n}
                    to="/shop"
                    search={(prev: any) => ({ ...prev, page: n })}
                    aria-current={n === page ? "page" : undefined}
                    className={`px-4 py-2 text-xs tracking-widest border ${
                      n === page
                        ? "bg-gold text-obsidian border-gold"
                        : "border-gold/25 text-ivory/80 hover:border-gold hover:text-gold"
                    }`}
                  >
                    {n}
                  </Link>
                ))}

                <Link
                  to="/shop"
                  search={(prev: any) => ({ ...prev, page: Math.min(totalPages, page + 1) })}
                  aria-label="Next page"
                  aria-disabled={page === totalPages}
                  rel="next"
                  className={`inline-flex items-center gap-1 px-4 py-2 text-xs uppercase tracking-widest border ${
                    page === totalPages
                      ? "border-gold/10 text-ivory/30 pointer-events-none"
                      : "border-gold/25 text-ivory/80 hover:border-gold hover:text-gold"
                  }`}
                >
                  <ChevronLeft className="size-3.5" />
                </Link>
              </nav>
            )}
          </>
        ) : (
          <div className="text-center py-20">
            <p className="text-ivory/50">{tr("no_products", lang)}</p>
            {hasActive && (
              <button
                onClick={() =>
                  navigate({
                    search: {
                      gender: "all",
                      q: "",
                      brand: "",
                      type: "",
                      tag: "",
                      sort: "best",
                      page: 1,
                    },
                  })
                }
                className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-ivory/60 hover:text-gold"
              >
                <X className="size-3.5" />
                {tr("filter_reset", lang)}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
