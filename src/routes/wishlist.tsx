import { STORE } from "@/config/store";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts } from "@/lib/products";
import { useWishlist } from "@/lib/local-lists";
import { ProductCard } from "@/components/ProductCard";

export const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [
      { title: `Mes favoris — ${STORE.name}` },
      {
        name: "description",
        content:
          `Retrouvez les parfums que vous avez enregistrés en favoris chez ${STORE.name}, livrés dans les 58 wilayas.`,
      },
      { property: "og:title", content: `Mes favoris — ${STORE.name}` },
      {
        property: "og:description",
        content:
          "Vos parfums enregistrés en favoris, prêts à commander avec paiement à la livraison.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // Personal, device-local list: no value in the index.
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { lang } = useLang();
  const { ids } = useWishlist();
  const { data: products, isLoading } = useProducts();

  const list = (products ?? []).filter((p) => ids.includes(p.id));

  return (
    <div className="lux-dark min-h-screen text-ivory">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 py-12 md:py-20">
        <h1 className="font-serif text-3xl md:text-4xl mb-2">{tr("wishlist", lang)}</h1>
        <div className="gold-rule w-24 mb-10" />

        {isLoading ? (
          <p className="text-ivory/50 text-sm">…</p>
        ) : list.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-ivory/70 mb-6">{tr("wishlist_empty", lang)}</p>
            <Link
              to="/shop"
              className="btn-gold inline-block px-8 py-4 text-xs font-bold uppercase tracking-widest"
            >
              {tr("nav_shop", lang)}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
