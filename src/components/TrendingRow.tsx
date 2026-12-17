import { Link } from "@tanstack/react-router";
import { Flame } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, type Product } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";

/**
 * Trending row built strictly from real catalog signals:
 * products tagged best-sellers, then featured ones, then the newest.
 * Out-of-stock products fall to the end. Nothing is fabricated.
 */
function rank(p: Product) {
  let score = 0;
  if ((p.tags ?? []).includes("best-sellers")) score += 4;
  if (p.featured) score += 3;
  if ((p.tags ?? []).includes("nouveautes")) score += 1;
  if (p.stock <= 0) score -= 5;
  return score;
}

export function TrendingRow() {
  const { lang } = useLang();
  const { data, isLoading } = useProducts();
  const list = [...(data ?? [])].sort((a, b) => rank(b) - rank(a)).slice(0, 8);

  if (!isLoading && list.length === 0) return null;

  return (
    <section
      className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 py-16 md:py-24"
      aria-labelledby="trending-title"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow text-gold inline-flex items-center gap-2 mb-2">
            <Flame className="size-3.5" aria-hidden="true" />
            {tr("trending_title", lang)}
          </p>
          <h2 id="trending-title" className="font-serif text-3xl md:text-4xl">
            {tr("trending_title", lang)}
          </h2>
          <p className="text-ivory/65 text-sm mt-2 max-w-lg">{tr("trending_sub", lang)}</p>
        </div>
        <Link
          to="/shop"
          className="text-xs uppercase tracking-widest border-b border-gold/30 pb-1 hover:border-gold hover:text-gold"
        >
          {tr("nav_shop", lang)} →
        </Link>
      </div>

      {isLoading && list.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[3/4] bg-ivory/10 mb-4" />
              <div className="h-4 w-2/3 bg-ivory/10" />
            </div>
          ))}
        </div>
      ) : (
        <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 md:grid md:grid-cols-4 md:gap-8 md:overflow-visible">
          {list.map((p) => (
            <div key={p.id} className="snap-start shrink-0 w-[62%] sm:w-[42%] md:w-auto">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
