import * as React from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, MessageCircle } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, type Product } from "@/lib/products";
import { productFamilies, FAMILY_LABEL, type Family } from "@/lib/scent";
import { ProductCard } from "@/components/ProductCard";
import { waLink } from "@/lib/brand";

type Occasion = "day" | "evening" | "special";
type Longevity = "light" | "strong";

/** Occasion is derived from the fragrance families already stored on the product. */
const OCCASION_FAMILIES: Record<Occasion, Family[]> = {
  day: ["fresh"],
  evening: ["sweet", "woody"],
  special: ["floral", "woody"],
};

function longevityOf(p: Product): Longevity | null {
  const c = (p.concentration ?? "").toLowerCase();
  if (!c) return null;
  if (c.includes("edt") || c.includes("cologne")) return "light";
  if (c.includes("edp") || c.includes("extrait") || c.includes("attar") || c.includes("huile"))
    return "strong";
  return null;
}

function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | "any";
  options: { v: T; l: string }[];
  onChange: (v: T | "any") => void;
}) {
  const { lang } = useLang();
  const all: { v: T | "any"; l: string }[] = [{ v: "any", l: tr("qf_any", lang) }, ...options];
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.25em] text-gold/80 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => (
          <button
            key={o.v}
            type="button"
            aria-pressed={value === o.v}
            onClick={() => onChange(o.v)}
            className={`px-3 py-2 text-[11px] uppercase tracking-wider border transition min-h-[40px] ${
              value === o.v
                ? "border-gold bg-gold/15 text-gold"
                : "border-gold/20 text-ivory/70 hover:border-gold/60"
            }`}
          >
            {o.l}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Interactive homepage finder. Filters the real catalog only — never invents
 * products, and hides itself while there is no catalog to filter.
 */
export function QuickFinder() {
  const { lang } = useLang();
  const { data: products, isLoading } = useProducts();
  const [gender, setGender] = React.useState<Product["gender"] | "any">("any");
  const [occasion, setOccasion] = React.useState<Occasion | "any">("any");
  const [family, setFamily] = React.useState<Family | "any">("any");
  const [longevity, setLongevity] = React.useState<Longevity | "any">("any");

  const results = React.useMemo(() => {
    const list = products ?? [];
    return list
      .filter((p) => {
        if (gender !== "any" && p.gender !== gender && p.gender !== "unisex") return false;
        const fams = productFamilies(p);
        if (family !== "any" && !fams.includes(family)) return false;
        if (occasion !== "any" && !fams.some((f) => OCCASION_FAMILIES[occasion].includes(f)))
          return false;
        if (longevity !== "any" && longevityOf(p) !== longevity) return false;
        return true;
      })
      .slice(0, 4);
  }, [products, gender, occasion, family, longevity]);

  if (!isLoading && (products ?? []).length === 0) return null;

  return (
    <section
      id="finder"
      className="bg-charcoal border-y border-gold/15 py-16 md:py-24 text-ivory"
      aria-labelledby="quick-finder-title"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8">
        <div className="text-center mb-10">
          <p className="eyebrow text-gold-soft inline-flex items-center gap-2 mb-3">
            <Sparkles className="size-3.5" aria-hidden="true" />
            {tr("qf_title", lang)}
          </p>
          <h2 id="quick-finder-title" className="font-serif text-3xl md:text-5xl mb-3">
            {tr("qf_title", lang)}
          </h2>
          <p className="text-ivory/70 max-w-xl mx-auto leading-relaxed">{tr("qf_sub", lang)}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <Chips
            label={tr("qf_gender", lang)}
            value={gender}
            onChange={setGender}
            options={[
              { v: "men" as const, l: lang === "ar" ? "رجال" : lang === "fr" ? "Homme" : "Men" },
              {
                v: "women" as const,
                l: lang === "ar" ? "نساء" : lang === "fr" ? "Femme" : "Women",
              },
              {
                v: "unisex" as const,
                l: lang === "ar" ? "للجنسين" : lang === "fr" ? "Unisexe" : "Unisex",
              },
            ]}
          />
          <Chips
            label={tr("qf_occasion", lang)}
            value={occasion}
            onChange={setOccasion}
            options={[
              { v: "day" as const, l: tr("occ_day", lang) },
              { v: "evening" as const, l: tr("occ_evening", lang) },
              { v: "special" as const, l: tr("occ_special", lang) },
            ]}
          />
          <Chips
            label={tr("qf_family", lang)}
            value={family}
            onChange={setFamily}
            options={(Object.keys(FAMILY_LABEL) as Family[]).map((f) => ({
              v: f,
              l: FAMILY_LABEL[f][lang],
            }))}
          />
          <Chips
            label={tr("qf_longevity", lang)}
            value={longevity}
            onChange={setLongevity}
            options={[
              { v: "light" as const, l: tr("long_light", lang) },
              { v: "strong" as const, l: tr("long_strong", lang) },
            ]}
          />
        </div>

        {results.length > 0 ? (
          <>
            <p className="text-[10px] uppercase tracking-[0.3em] text-gold/80 mb-5">
              {tr("qf_results", lang)}
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 md:gap-8">
              {results.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        ) : (
          !isLoading && (
            <div className="text-center border border-gold/15 bg-onyx p-8">
              <p className="text-ivory/75 mb-5">{tr("qf_no_results", lang)}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setGender("any");
                    setOccasion("any");
                    setFamily("any");
                    setLongevity("any");
                  }}
                  className="border border-gold/40 text-gold px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-gold/10 transition"
                >
                  {tr("qf_reset", lang)}
                </button>
                <a
                  href={waLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-obsidian px-6 py-3 text-xs font-bold uppercase tracking-widest"
                >
                  <MessageCircle className="size-4" />
                  {tr("wa_float_cta", lang)}
                </a>
              </div>
            </div>
          )
        )}

        <div className="text-center mt-10">
          <Link
            to="/finder"
            className="text-xs uppercase tracking-widest border-b border-gold/30 pb-1 hover:border-gold hover:text-gold"
          >
            {tr("finder_cta", lang)} →
          </Link>
        </div>
      </div>
    </section>
  );
}
