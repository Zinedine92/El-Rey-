import { Link } from "@tanstack/react-router";
import { optimizedImage } from "@/lib/image";
import { useLang, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, localizedName } from "@/lib/products";
import { useRecentSlugs } from "@/lib/local-lists";

/** Locally stored recently viewed products (no account needed). */
export function RecentlyViewed({ excludeSlug }: { excludeSlug?: string }) {
  const { lang } = useLang();
  const slugs = useRecentSlugs();
  const { data: products } = useProducts();

  const list = slugs
    .filter((s) => s !== excludeSlug)
    .map((s) => (products ?? []).find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .slice(0, 6);

  if (list.length === 0) return null;

  return (
    <section className="max-w-5xl mx-auto px-5 sm:px-6 md:px-8 py-10">
      <h2 className="font-serif text-2xl md:text-3xl mb-5">{tr("recently_viewed", lang)}</h2>
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
        {list.map((p) => {
          const name = localizedName(p, lang);
          return (
            <Link
              key={p.id}
              to="/products/$slug"
              params={{ slug: p.slug }}
              className="w-36 sm:w-40 shrink-0 snap-start group"
            >
              <div className="aspect-square bg-obsidian/40 border border-gold/15 overflow-hidden mb-2">
                {p.images?.[0] ? (
                  <img
                    src={optimizedImage(p.images[0], 400)}
                    width={400}
                    height={400}
                    alt={name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center">
                    <span className="font-serif text-2xl text-ivory/30">{name.slice(0, 2)}</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-ivory/85 line-clamp-2 group-hover:text-gold transition">
                {name}
              </p>
              <p className="text-xs font-bold text-gold">{formatDZD(p.price, lang)}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
