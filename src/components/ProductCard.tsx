import { Link } from "@tanstack/react-router";
import { optimizedImage, optimizedSrcSet } from "@/lib/image";
import { Heart, Plus } from "lucide-react";
import { toast } from "sonner";
import { useLang, useCart, formatDZD } from "@/lib/store";
import { type Product, localizedName } from "@/lib/products";
import { tr } from "@/lib/i18n";
import { useAllVariants, variantPriceRange, defaultVariant, variantLabel } from "@/lib/variants";
import { useWishlist } from "@/lib/local-lists";
import { track, CURRENCY, itemPayload } from "@/lib/analytics";

const GENDER_LABEL = {
  men: { ar: "رجالي", fr: "Homme", en: "Men" },
  women: { ar: "نسائي", fr: "Femme", en: "Women" },
  unisex: { ar: "للجنسين", fr: "Unisexe", en: "Unisex" },
} as const;

// Heuristic badges derived from product fields (no schema changes required).
function getBadges(p: Product) {
  const badges: Array<{ key: string; cls: string }> = [];
  if (p.featured) badges.push({ key: "badge_best", cls: "bg-gold text-obsidian" });
  // New if created within last 21 days
  // products array type may carry created_at — guard for safety
  const created = (p as unknown as { created_at?: string }).created_at;
  if (created) {
    const days = (Date.now() - new Date(created).getTime()) / 86400000;
    if (days < 21 && !p.featured)
      badges.push({ key: "badge_new", cls: "bg-emerald-700 text-white" });
  }
  if (p.compare_at_price && Number(p.compare_at_price) > Number(p.price)) {
    badges.push({ key: "badge_sale", cls: "bg-red-600 text-white" });
  }
  return badges.slice(0, 2);
}

export function ProductCard({
  product,
  tone = "dark",
}: {
  product: Product;
  tone?: "light" | "dark";
}) {
  const { lang } = useLang();
  const { add } = useCart();
  const name = localizedName(product, lang);
  const img = product.images?.[0];
  const badges = getBadges(product);
  const lowStock = product.stock > 0 && product.stock <= 5;
  const dark = tone === "dark";
  const { data: variantMap } = useAllVariants();
  const variants = variantMap?.get(product.id) ?? [];
  const range = variantPriceRange(variants);
  const sizesLabel = variants.length > 1 ? variants.map((v) => `${v.size_ml}ml`).join(" · ") : null;
  const { has, toggle } = useWishlist();
  const wished = has(product.id);

  const soldOut = variants.length > 0 ? !variants.some((v) => v.stock > 0) : product.stock <= 0;
  const needsSize = variants.length > 1;

  const quickAdd = () => {
    const v = variants.length > 0 ? defaultVariant(variants) : null;
    const price = v ? Number(v.price) : Number(product.price);
    add({
      product_id: product.id,
      slug: product.slug,
      name,
      price,
      image: (v?.image ?? undefined) || img,
      size_ml: v ? v.size_ml : product.size_ml,
      variant_id: v?.id ?? null,
      variant_label: v ? variantLabel(v, lang) : null,
    });
    track("add_to_cart", {
      currency: CURRENCY,
      value: price,
      items: [
        itemPayload({
          id: product.id,
          name,
          price,
          brand: product.brand,
          category: product.category,
          variant: v ? variantLabel(v, lang) : null,
        }),
      ],
    });
    toast.success(tr("in_cart", lang));
  };

  return (
    <div className="group relative">
      <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
        <div
          className={`relative overflow-hidden aspect-[3/4] mb-5 outline outline-1 -outline-offset-1 transition-shadow duration-500 ${dark ? "bg-charcoal outline-gold/20 group-hover:shadow-[0_26px_60px_-28px_rgba(0,0,0,0.8)]" : "bg-charcoal outline-black/5 group-hover:shadow-[0_26px_60px_-28px_rgba(10,10,10,0.45)]"}`}
        >
          {img ? (
            <img
              src={optimizedImage(img, 600)}
              srcSet={optimizedSrcSet(img, [400, 600, 900])}
              sizes="(min-width: 1024px) 33vw, 50vw"
              width={600}
              height={800}
              alt={name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full grid place-items-center bg-onyx">
              <span className="font-serif text-2xl text-ivory/30">{name.slice(0, 2)}</span>
            </div>
          )}

          {/* Top-start badges */}
          {badges.length > 0 && (
            <div className="absolute top-3 start-3 flex flex-col gap-1.5">
              {badges.map((b) => (
                <span
                  key={b.key}
                  className={`${b.cls} text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold shadow-sm`}
                >
                  {tr(b.key as never, lang)}
                </span>
              ))}
            </div>
          )}

          {/* Low stock urgency */}
          {lowStock && (
            <div className="absolute top-12 end-3 bg-red-600 text-white text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold animate-pulse">
              {tr("badge_limited", lang)}
            </div>
          )}

          {soldOut && (
            <span className="absolute inset-x-0 bottom-0 bg-obsidian/85 text-ivory text-[10px] py-2 text-center uppercase tracking-[0.2em] font-bold backdrop-blur-sm">
              {tr("avail_out", lang)}
            </span>
          )}

          <span className="absolute bottom-3 start-3 bg-gold text-obsidian text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold">
            {GENDER_LABEL[product.gender][lang]}
          </span>
        </div>
        <h3 className={`font-serif text-xl mb-1 ${dark ? "text-ivory" : ""}`}>{name}</h3>
        {product.notes_top && product.notes_top.length > 0 && (
          <p
            className={`text-xs uppercase tracking-widest mb-2 ${dark ? "text-ivory/55" : "text-ivory/70"}`}
          >
            {product.notes_top.slice(0, 3).join(" · ")}
          </p>
        )}

        {/* Sizes — real variants first, otherwise the product's own volume */}
        {sizesLabel ? (
          <p className="flex flex-wrap items-center gap-1.5 mb-1.5">
            {variants.map((v) => (
              <span
                key={v.id}
                className={`text-[10px] px-1.5 py-0.5 border uppercase tracking-wider ${
                  v.stock > 0
                    ? "border-gold/40 text-gold/90"
                    : "border-ivory/15 text-ivory/35 line-through"
                }`}
              >
                {v.size_ml}ml
              </span>
            ))}
          </p>
        ) : product.size_ml ? (
          <p className="text-[10px] uppercase tracking-widest text-ivory/50 mb-1.5">
            {product.size_ml}ml
          </p>
        ) : null}

        <div className="flex items-baseline gap-2">
          <p className="font-bold text-gold">
            {range
              ? range.min === range.max
                ? formatDZD(range.min, lang)
                : `${lang === "ar" ? "ابتداءً من" : lang === "fr" ? "dès" : "from"} ${formatDZD(range.min, lang)}`
              : formatDZD(product.price, lang)}
          </p>
          {!range &&
            product.compare_at_price &&
            Number(product.compare_at_price) > Number(product.price) && (
              <p className="text-xs line-through text-ivory/40">
                {formatDZD(Number(product.compare_at_price), lang)}
              </p>
            )}
        </div>

        {/* Availability — derived from real stock only */}
        <p
          className={`mt-1 text-[10px] uppercase tracking-widest ${
            soldOut ? "text-ivory/45" : lowStock ? "text-red-400" : "text-emerald-400/90"
          }`}
        >
          {soldOut
            ? tr("avail_out", lang)
            : lowStock
              ? tr("avail_low", lang)
              : tr("avail_in_stock", lang)}
        </p>
      </Link>

      {/* Wishlist — local, no account needed */}
      <button
        type="button"
        onClick={() => {
          // Fire AddToWishlist only when the item is being added, never on removal.
          if (!wished) {
            const v = variants.length > 0 ? defaultVariant(variants) : null;
            const price = v ? Number(v.price) : Number(product.price);
            track("add_to_wishlist", {
              currency: CURRENCY,
              value: price,
              items: [
                itemPayload({
                  id: product.id,
                  name,
                  price,
                  brand: product.brand,
                  category: product.category,
                }),
              ],
            });
          }
          toggle(product.id);
        }}
        aria-label={wished ? tr("wishlist_remove", lang) : tr("wishlist_add", lang)}
        aria-pressed={wished}
        className="absolute top-3 end-3 grid place-items-center size-9 rounded-full bg-obsidian/70 backdrop-blur border border-gold/25 text-ivory/80 hover:text-gold transition"
      >
        <Heart className={`size-4 ${wished ? "fill-gold text-gold" : ""}`} />
      </button>

      {/* Quick add / quick choose — always reachable on mobile */}
      {!soldOut &&
        (needsSize ? (
          <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 border border-gold/40 text-gold text-[10px] uppercase tracking-widest font-bold px-3 py-2.5 hover:bg-gold/10 transition"
          >
            <Plus className="size-3.5" /> {tr("choose_size_first", lang)}
          </Link>
        ) : (
          <button
            type="button"
            onClick={quickAdd}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 border border-gold/40 text-gold text-[10px] uppercase tracking-widest font-bold px-3 py-2.5 hover:bg-gold hover:text-obsidian transition"
          >
            <Plus className="size-3.5" /> {tr("quick_add", lang)}
          </button>
        ))}
    </div>
  );
}

export { tr };
