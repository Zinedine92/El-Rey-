import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { optimizedImage } from "@/lib/image";
import { toast } from "sonner";
import { Check, Truck, ShieldCheck, RefreshCcw, MessageCircle, BadgeCheck } from "lucide-react";
import { useLang, useCart, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProduct, useProducts, localizedName, localizedDesc, type Product } from "@/lib/products";
import {
  suitabilityPoints,
  expectationRows,
  productFamilies,
  FAMILY_LABEL,
  AUDIENCE_LABEL,
} from "@/lib/scent";
import { waLink } from "@/lib/brand";
import { supabase } from "@/integrations/supabase/client";
import { buildProductJsonLd } from "@/lib/product-schema";
import { SizeSelector } from "@/components/SizeSelector";
import { ProductGallery } from "@/components/ProductGallery";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { ProductReviews } from "@/components/ProductReviews";
import { pushRecent } from "@/lib/local-lists";
import { track, CURRENCY, itemPayload } from "@/lib/analytics";
import {
  useProductVariants,
  defaultVariant,
  variantLabel,
  type ProductVariant,
} from "@/lib/variants";
import * as React from "react";

export const Route = createFileRoute("/products/$slug")({
  loader: async ({ params }) => {
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("slug", params.slug)
      .maybeSingle();
    // Unknown slug: respond with a real 404 instead of a soft 200 page.
    if (!data) throw notFound();
    let variants: any[] = [];
    let reviews: any[] = [];
    if (data?.id) {
      const { data: v } = await supabase
        .from("product_variants" as any)
        .select("size_ml,label,price,stock,sku")
        .eq("product_id", data.id)
        .eq("active", true)
        .order("size_ml", { ascending: true });
      variants = (v as any[]) ?? [];
      const { data: rv } = await supabase
        .from("product_reviews" as any)
        .select("author_name,rating,body,review_date")
        .eq("product_id", data.id)
        .eq("approved", true)
        .order("review_date", { ascending: false });
      reviews = (rv as any[]) ?? [];
    }
    return { product: data, variants, reviews };
  },
  head: ({ params, loaderData }) => {
    const p = loaderData?.product;
    const name = p?.name_fr || p?.name_en || "Parfum";
    // Always produce a descriptive, non-empty meta description (>50 chars)
    const fallback = p
      ? `${name}${p.brand ? ` de ${p.brand}` : ""}${p.size_ml ? ` ${p.size_ml} ml` : ""} — parfum de luxe disponible en Algérie. Livraison 58 wilayas, paiement à la livraison.`
      : "Parfums de luxe en Algérie — livraison 58 wilayas, paiement à la livraison.";
    const raw = (p?.description_fr || p?.description_en || "").trim();
    // Short real descriptions get the verified shipping/payment note appended
    // so every product keeps a useful-length snippet in search results.
    const suffix = " Livraison 58 wilayas, paiement à la livraison.";
    const base = raw.length >= 50 ? (raw.length < 110 ? raw + suffix : raw) : fallback;
    // Truncate at a word boundary so snippets never end mid-word in search/social cards.
    const desc =
      base.length <= 160
        ? base
        : `${base
            .slice(0, 157)
            .replace(/\s+\S*$/, "")
            .trimEnd()}…`;

    const url = `https://isaacparfum.online/products/${params.slug}`;
    // Social crawlers and Google require absolute image URLs.
    const toAbsolute = (src: string) =>
      src.startsWith("http")
        ? src
        : `https://isaacparfum.online${src.startsWith("/") ? "" : "/"}${src}`;
    const images = (p?.images ?? []).filter(Boolean).map(toAbsolute);
    const first = images[0];
    // Share preview image: storage photos go through the share-sized endpoint
    // (1200px WebP); other images are pointed at the primary domain directly.
    const image = first
      ? first.includes("/storage/v1/object/public/")
        ? `https://isaacparfum.online/og-image/${params.slug}`
        : first.replace(/^https:\/\/(www\.)?isaacparfum\.com\//, "https://isaacparfum.online/")
      : undefined;
    const variantList = (loaderData?.variants ?? []) as { price: number; stock?: number | null }[];
    const priceNum = variantList.length
      ? Math.min(...variantList.map((v) => Number(v.price)).filter(Number.isFinite))
      : Number(p?.price);
    const inStock = variantList.length
      ? variantList.some((v) => (v.stock ?? 1) > 0)
      : (p?.stock ?? 1) > 0;
    return {
      meta: [
        {
          title: p
            ? `${name} — ISAAC PARADISE DE PARFUM`
            : "Produit introuvable — ISAAC PARADISE DE PARFUM",
        },
        { name: "description", content: desc },
        // Unknown slug (loader threw notFound) must never be indexed.
        ...(p ? [] : [{ name: "robots", content: "noindex" } as const]),
        { property: "og:title", content: `${name} — ISAAC PARADISE DE PARFUM` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: `${name} — ISAAC PARADISE DE PARFUM` },
        { name: "twitter:description", content: desc },
        ...(p && Number.isFinite(priceNum)
          ? [
              { property: "product:price:amount", content: String(priceNum) } as const,
              { property: "product:price:currency", content: "DZD" } as const,
              {
                property: "product:availability",
                content: inStock ? "in stock" : "out of stock",
              } as const,
              { property: "product:condition", content: "new" } as const,
              { property: "product:retailer_item_id", content: params.slug } as const,
              ...(p.brand ? [{ property: "product:brand", content: p.brand } as const] : []),
            ]
          : []),
        ...(image
          ? [
              { property: "og:image", content: image } as const,
              { property: "og:image:alt", content: name } as const,
              { name: "twitter:image", content: image } as const,
              { name: "twitter:image:alt", content: name } as const,
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: p
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify(
                buildProductJsonLd(
                  {
                    slug: params.slug,
                    name,
                    description: desc,
                    images,
                    brand: p.brand,
                    category: p.category,
                    price: p.price,
                    stock: p.stock,
                    size_ml: p.size_ml,
                    variants: loaderData?.variants ?? [],
                    reviews: (loaderData?.reviews ?? []).map((r: any) => ({
                      author: r.author_name,
                      rating: Number(r.rating),
                      body: r.body,
                      datePublished: r.review_date,
                    })),
                  },
                  url,
                ),
              ),
            },

            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Accueil",
                    item: "https://isaacparfum.online/",
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "Boutique",
                    item: "https://isaacparfum.online/shop",
                  },
                  { "@type": "ListItem", position: 3, name, item: url },
                ],
              }),
            },
          ]
        : [],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const loaderData = Route.useLoaderData();
  const { lang } = useLang();
  const { add } = useCart();
  const { data: product, isLoading } = useProduct(
    slug,
    (loaderData?.product as unknown as Product | undefined) ?? undefined,
  );
  const { data: allProducts } = useProducts();
  const { data: variants } = useProductVariants(product?.id);
  const [selected, setSelected] = React.useState<ProductVariant | null>(null);

  React.useEffect(() => {
    if (variants && variants.length > 0) setSelected((cur) => cur ?? defaultVariant(variants));
  }, [variants]);

  React.useEffect(() => {
    if (!product) return;
    pushRecent(product.slug);
    track("view_item", {
      currency: CURRENCY,
      value: Number(product.price),
      items: [
        itemPayload({
          id: product.id,
          name: product.name_fr || product.name_en,
          price: Number(product.price),
          brand: product.brand,
          category: product.category,
        }),
      ],
    });
  }, [product?.id]);

  const onSelectVariant = (v: ProductVariant) => {
    setSelected(v);
    if (product) {
      track("select_size", {
        item_id: product.id,
        item_name: product.name_fr || product.name_en,
        item_variant: variantLabel(v, lang),
        price: Number(v.price),
        currency: CURRENCY,
      });
    }
  };

  const related = (allProducts ?? [])
    .filter((p) => p.slug !== slug && p.stock > 0)
    .sort((a, b) => {
      const score = (x: typeof a) =>
        (product && x.gender === product.gender ? 2 : 0) +
        (product && x.category && x.category === product.category ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 4);

  if (isLoading) {
    // Server-rendered fallback from loader data so crawlers get a real H1 + description.
    const lp = loaderData?.product;
    const lpName = lp ? lp.name_fr || lp.name_en : "";
    const lpDesc = lp ? lp.description_fr || lp.description_en || "" : "";
    return (
      <article className="lux-dark text-ivory max-w-7xl mx-auto px-5 sm:px-6 md:px-8 py-16">
        {lp?.brand && (
          <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3">{lp.brand}</p>
        )}
        <h1 className="font-serif text-2xl sm:text-3xl md:text-5xl mb-4">{lpName || "…"}</h1>
        {lpDesc && <p className="text-ivory/70 max-w-2xl">{lpDesc}</p>}
        <p className="mt-6">
          <Link to="/shop" className="text-gold underline">
            {tr("nav_shop", lang)}
          </Link>
        </p>
      </article>
    );
  }
  if (!product) return <div className="py-32 text-center">Not found</div>;

  const name = localizedName(product, lang);
  const desc = localizedDesc(product, lang);
  const hasVariants = (variants?.length ?? 0) > 0;
  const activePrice = hasVariants && selected ? Number(selected.price) : Number(product.price);
  const activeCompare = hasVariants
    ? (selected?.compare_at_price ?? null)
    : (product.compare_at_price ?? null);
  const img = (hasVariants && selected?.image) || product.images?.[0];
  const soldOut = hasVariants ? !(variants ?? []).some((v) => v.stock > 0) : product.stock <= 0;
  const selectionMissing = hasVariants && (!selected || selected.stock <= 0);
  const points = suitabilityPoints(product, lang);
  const rows = expectationRows(product, lang);
  const facts: string[] = [
    AUDIENCE_LABEL[product.gender][lang],
    ...(product.size_ml ? [lang === "ar" ? `${product.size_ml} مل` : `${product.size_ml} ml`] : []),
    ...productFamilies(product).map((f) => FAMILY_LABEL[f][lang]),
  ];

  const addToCart = () => {
    if (hasVariants && !selected) {
      toast.error(
        lang === "ar"
          ? "اختر الحجم أولاً"
          : lang === "fr"
            ? "Choisissez d'abord la taille"
            : "Please choose a size first",
      );
      return;
    }
    if (selected && selected.stock <= 0) {
      toast.error(
        lang === "ar"
          ? "هذا الحجم غير متوفر"
          : lang === "fr"
            ? "Taille indisponible"
            : "This size is unavailable",
      );
      return;
    }
    add({
      product_id: product.id,
      slug: product.slug,
      name,
      price: activePrice,
      image: img,
      size_ml: selected ? selected.size_ml : product.size_ml,
      variant_id: selected?.id ?? null,
      variant_label: selected ? variantLabel(selected, lang) : null,
    });
    track("add_to_cart", {
      currency: CURRENCY,
      value: activePrice,
      items: [
        itemPayload({
          id: product.id,
          name,
          price: activePrice,
          brand: product.brand,
          category: product.category,
          variant: selected ? variantLabel(selected, lang) : null,
        }),
      ],
    });
    toast.success(tr("in_cart", lang));
  };

  const trustItems = [
    { Icon: Truck, text: tr("trust_all_dz", lang) },
    { Icon: ShieldCheck, text: tr("trust_check_now", lang) },
    { Icon: RefreshCcw, text: tr("trust_exchange", lang) },
    { Icon: BadgeCheck, text: tr("trust_authentic", lang) },
    { Icon: MessageCircle, text: tr("trust_wa", lang) },
  ];

  return (
    <article className="lux-dark text-ivory pb-28 md:pb-0">
      <nav aria-label="breadcrumb" className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 pt-4">
        <ol className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest text-ivory/55">
          <li>
            <Link to="/" className="hover:text-gold transition">
              {tr("nav_home", lang)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/shop" className="hover:text-gold transition">
              {tr("nav_shop", lang)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-gold truncate max-w-[55vw]" aria-current="page">
            {name}
          </li>
        </ol>
      </nav>

      <section className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 pt-3 pb-6 md:py-12 grid md:grid-cols-2 gap-6 md:gap-16">
        <ProductGallery
          images={
            img ? [img, ...(product.images ?? []).filter((s) => s !== img)] : (product.images ?? [])
          }
          alt={product.brand && !name.toLowerCase().includes(String(product.brand).toLowerCase()) ? `${product.brand} ${name}` : `${name}${product.size_ml ? ` ${product.size_ml}ml` : ""}`}
        />

        <div className="flex flex-col justify-center">
          <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-2 md:mb-3">
            {[product.brand, product.category].filter(Boolean).join(" · ")}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl md:text-5xl mb-3 md:mb-4">{name}</h1>

          {/* Quick facts — only from stored data */}
          {facts.length > 0 && (
            <ul className="flex flex-wrap gap-2 mb-3 md:mb-4">
              {facts.map((f) => (
                <li
                  key={f}
                  className="border border-gold/25 bg-ivory/[0.04] text-ivory/85 text-[11px] px-3 py-1.5 uppercase tracking-wider"
                >
                  {f}
                </li>
              ))}
            </ul>
          )}

          {/* Price first, before any deep detail */}
          <div className="flex items-baseline gap-3 mb-2 md:mb-3">
            <p className="text-2xl md:text-3xl font-bold text-gold">
              {formatDZD(activePrice, lang)}
            </p>
            {activeCompare && Number(activeCompare) > activePrice && (
              <p className="text-sm text-ivory/50 line-through">
                {formatDZD(Number(activeCompare), lang)}
              </p>
            )}
            {hasVariants && selected && (
              <span className="text-xs text-ivory/60 uppercase tracking-widest">
                {variantLabel(selected, lang)}
              </span>
            )}
          </div>
          {!soldOut ? (
            <p className="text-xs text-emerald-400 mb-4 md:mb-6">{tr("in_stock_note", lang)}</p>
          ) : (
            <p className="text-xs text-red-400 mb-4 md:mb-6">{tr("out_of_stock_short", lang)}</p>
          )}

          {hasVariants && (
            <SizeSelector
              variants={variants ?? []}
              selectedId={selected?.id ?? null}
              onSelect={onSelectVariant}
            />
          )}

          {/* Primary CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            {!soldOut ? (
              <Link
                to="/offer/$slug"
                params={{ slug: product.slug }}
                search={selected ? { v: selected.id } : {}}
                className="btn-gold flex-1 py-4 px-8 text-sm font-bold uppercase tracking-widest text-center min-h-[56px] grid place-items-center"
              >
                {lang === "ar"
                  ? "اطلب الآن — الدفع عند الاستلام"
                  : lang === "fr"
                    ? "Commander — paiement à la livraison"
                    : "Order now — cash on delivery"}
              </Link>
            ) : (
              <a
                href={waLink(
                  `${name} — ${lang === "ar" ? "واش راهو متوفر؟" : lang === "fr" ? "est-il disponible ?" : "is it available?"}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold flex-1 py-4 px-8 text-sm font-bold uppercase tracking-widest text-center min-h-[56px] grid place-items-center"
              >
                {tr("ask_on_wa", lang)}
              </a>
            )}
            <button
              onClick={addToCart}
              disabled={soldOut || selectionMissing}
              className="border border-ivory/30 text-ivory py-4 px-8 text-xs font-bold uppercase tracking-widest hover:border-gold hover:text-gold transition disabled:opacity-50 disabled:cursor-not-allowed min-h-[56px]"
            >
              {tr("add_to_cart", lang)}
            </button>
          </div>

          {/* Trust block right next to the CTA */}
          <div className="mt-5 md:mt-6 border border-gold/20 bg-ivory/[0.04] p-4 sm:p-5">
            <p className="text-[11px] uppercase tracking-[0.25em] text-ivory/70 mb-3">
              {tr("trust_block_title", lang)}
            </p>
            <ul className="space-y-2">
              {trustItems.map(({ Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5 text-sm text-ivory/85">
                  <Icon className="size-4 mt-0.5 text-gold shrink-0" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Who is it for */}
      {points.length > 0 && (
        <section className="max-w-5xl mx-auto px-5 sm:px-6 md:px-8 pb-4">
          <h2 className="font-serif text-2xl md:text-3xl mb-5">{tr("for_you_title", lang)}</h2>
          <ul className="grid sm:grid-cols-2 gap-3">
            {points.map((p) => (
              <li
                key={p}
                className="flex items-start gap-3 bg-ivory/[0.04] border border-gold/15 p-4 text-sm"
              >
                <Check className="size-4 mt-0.5 text-gold shrink-0" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* What to expect */}
      {rows.length > 0 && (
        <section className="max-w-5xl mx-auto px-5 sm:px-6 md:px-8 py-10">
          <h2 className="font-serif text-2xl md:text-3xl mb-5">{tr("expect_title", lang)}</h2>
          <dl className="grid sm:grid-cols-2 gap-px bg-gold/15 border border-gold/15">
            {rows.map((r) => (
              <div key={r.key} className="bg-obsidian p-4">
                <dt className="text-[10px] uppercase tracking-[0.2em] text-ivory/50 mb-1">
                  {tr(r.label as never, lang)}
                </dt>
                <dd className="text-sm font-medium">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {desc && (
        <section className="max-w-3xl mx-auto px-5 sm:px-6 md:px-8 pb-10">
          <h2 className="font-serif text-2xl md:text-3xl mb-4">{tr("description", lang)}</h2>
          <p className="text-ivory/75 leading-relaxed">{desc}</p>
        </section>
      )}

      {/* Notes pyramid */}
      {product.notes_top?.length || product.notes_heart?.length || product.notes_base?.length ? (
        <section className="border-y border-gold/15 py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-5 sm:px-6 md:px-8">
            <p className="text-gold text-xs uppercase tracking-[0.4em] mb-6">
              {tr("composition", lang)}
            </p>
            <h2 className="font-serif text-3xl md:text-5xl mb-12">{name}</h2>

            <div className="space-y-10 border-s border-white/10 ps-10">
              {[
                { key: "notes_top", title: "notes_top", arr: product.notes_top, opacity: 1 },
                {
                  key: "notes_heart",
                  title: "notes_heart",
                  arr: product.notes_heart,
                  opacity: 0.5,
                },
                { key: "notes_base", title: "notes_base", arr: product.notes_base, opacity: 0.2 },
              ].map((n) =>
                n.arr && n.arr.length > 0 ? (
                  <div key={n.key} className="relative">
                    <div
                      className="absolute -start-[45px] top-1 size-2 bg-gold rounded-full"
                      style={{ opacity: n.opacity }}
                      aria-hidden="true"
                    />
                    <h3 className="text-xs uppercase tracking-widest text-gold mb-2 font-bold">
                      {tr(n.title as never, lang)}
                    </h3>
                    <p className="text-xl md:text-2xl font-serif text-ivory">{n.arr.join(" · ")}</p>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        </section>
      ) : null}

      {related.length > 0 && (
        <section className="max-w-5xl mx-auto px-5 sm:px-6 md:px-8 py-10">
          <h2 className="font-serif text-2xl md:text-3xl mb-5">{tr("related_title", lang)}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((r) => {
              const rName = localizedName(r, lang);
              const rImg = r.images?.[0];
              return (
                <Link
                  key={r.id}
                  to="/products/$slug"
                  params={{ slug: r.slug }}
                  className="group block"
                >
                  <div className="aspect-square bg-obsidian/40 border border-gold/15 overflow-hidden mb-2">
                    {rImg ? (
                      <img
                        src={optimizedImage(rImg, 400)}
                        width={400}
                        height={400}
                        alt={rName}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center">
                        <span className="font-serif text-2xl text-ivory/30">
                          {rName.slice(0, 2)}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-ivory/90 line-clamp-2 group-hover:text-gold transition">
                    {rName}
                  </p>
                  <p className="text-sm font-bold text-gold">{formatDZD(r.price, lang)}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <ProductReviews productId={product.id} />

      <RecentlyViewed excludeSlug={product.slug} />

      <div className="max-w-5xl mx-auto px-6 md:px-8 py-12 text-center flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/shop"
          className="text-xs uppercase tracking-widest text-ivory/80 border-b border-ivory/25 pb-1 hover:border-gold hover:text-gold"
        >
          ← {tr("continue_shopping", lang)}
        </Link>
        <Link
          to="/finder"
          className="text-xs uppercase tracking-widest text-ivory/80 border-b border-ivory/25 pb-1 hover:border-gold hover:text-gold"
        >
          {tr("finder_cta", lang)}
        </Link>
      </div>

      {/* Sticky mobile CTA */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-obsidian/95 backdrop-blur border-t border-gold/20 px-4 py-3 flex items-center gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-ivory/50 truncate">{name}</p>
          <p className="font-bold text-gold">
            {formatDZD(activePrice, lang)}
            {hasVariants && selected && (
              <span className="ms-2 text-[10px] font-normal uppercase tracking-widest text-ivory/60">
                {variantLabel(selected, lang)}
              </span>
            )}
          </p>
        </div>
        {!soldOut ? (
          <Link
            to="/offer/$slug"
            params={{ slug: product.slug }}
            className="btn-gold flex-1 text-center text-xs font-bold uppercase tracking-widest py-3.5 min-h-[48px] grid place-items-center"
          >
            {lang === "ar" ? "اطلب الآن" : lang === "fr" ? "Commander" : "Order now"}
          </Link>
        ) : (
          <a
            href={waLink(name)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold flex-1 text-center text-xs font-bold uppercase tracking-widest py-3.5 min-h-[48px] grid place-items-center"
          >
            {tr("ask_on_wa", lang)}
          </a>
        )}
      </div>
    </article>
  );
}
