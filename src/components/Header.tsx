import { Link } from "@tanstack/react-router";
import logoUrl from "@/assets/isaak-logo.webp";
import { ShoppingBag, Heart } from "lucide-react";
import { useLang, useCart } from "@/lib/store";
import { useWishlist } from "@/lib/local-lists";
import { SearchBox } from "@/components/SearchBox";
import { LANGS, tr } from "@/lib/i18n";

export function Header() {
  const { lang, setLang } = useLang();
  const { count } = useCart();
  const { count: wishCount } = useWishlist();

  return (
    <nav className="sticky top-0 z-50 bg-obsidian/90 backdrop-blur-md border-b border-gold/25 px-6 md:px-8 py-4">
      <div className="max-w-7xl mx-auto grid grid-cols-3 items-center gap-4">
        <div className="flex gap-4 text-[11px] uppercase tracking-widest font-semibold">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`px-1 py-2 hover:text-gold transition-colors ${lang === l.code ? "text-gold" : "text-ivory/75"}`}
              aria-label={l.native}
            >
              {l.label}
            </button>
          ))}
        </div>

        <Link
          to="/"
          aria-label="ISAAC PARADISE DE PARFUM"
          className="flex flex-col items-center gap-1 text-ivory"
        >
          <img
            src={logoUrl}
            alt="ISAAC PARADISE DE PARFUM"
            className="h-9 sm:h-11 md:h-14 w-auto"
            width={980}
            height={912}
            fetchPriority="high"
          />
          <span className="block font-serif tracking-[0.22em] text-[8px] sm:text-[10px] md:text-[11px] text-gold whitespace-nowrap">
            ISAAC PARADISE DE PARFUM
          </span>
        </Link>

        <div className="flex items-center justify-end gap-3 sm:gap-5 md:gap-7">
          <Link
            to="/"
            className="text-xs uppercase tracking-widest hover:text-gold transition-colors"
            activeProps={{ className: "text-gold" }}
            activeOptions={{ exact: true }}
          >
            {tr("nav_home", lang)}
          </Link>
          <Link
            to="/shop"
            className="text-xs uppercase tracking-widest hover:text-gold transition-colors"
          >
            {tr("nav_shop", lang)}
          </Link>
          <Link
            to="/lunettes"
            className="text-xs uppercase tracking-widest hover:text-gold transition-colors"
            activeProps={{ className: "text-gold" }}
          >
            {lang === "ar" ? "نظارات" : lang === "fr" ? "Lunettes" : "Sunglasses"}
          </Link>

          <Link
            to="/faq"
            className="hidden lg:inline text-xs uppercase tracking-widest hover:text-gold transition-colors"
          >
            {tr("nav_faq", lang)}
          </Link>
          <Link
            to="/contact"
            className="hidden lg:inline text-xs uppercase tracking-widest hover:text-gold transition-colors"
          >
            {tr("nav_contact", lang)}
          </Link>
          <SearchBox />
          <Link
            to="/wishlist"
            aria-label={tr("wishlist", lang)}
            className="relative hover:text-gold transition-colors"
          >
            <Heart className={`w-4 h-4 ${wishCount > 0 ? "fill-gold text-gold" : ""}`} />
            {wishCount > 0 && (
              <span className="absolute -top-2 -end-2 bg-gold text-obsidian text-[10px] rounded-full size-4 grid place-items-center font-bold">
                {wishCount}
              </span>
            )}
          </Link>
          <Link
            to="/cart"
            aria-label={tr("cart", lang)}
            className="relative flex items-center gap-2 text-xs uppercase tracking-widest font-bold hover:text-gold transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{tr("cart", lang)}</span>
            {count > 0 && (
              <span className="absolute -top-2 -end-2 sm:static sm:ms-1 bg-gold text-obsidian text-[10px] rounded-full size-5 grid place-items-center font-bold">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </nav>
  );
}
