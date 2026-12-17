import { createFileRoute, Link } from "@tanstack/react-router";
import * as React from "react";
import { Sparkles, ArrowLeft, ArrowRight } from "lucide-react";
import { useLang, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, localizedName, type Product } from "@/lib/products";
import { productFamilies, FAMILY_LABEL, AUDIENCE_LABEL } from "@/lib/scent";

export const Route = createFileRoute("/finder")({
  head: () => ({
    meta: [
      { title: "Trouvez votre parfum — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Répondez à 4 questions rapides (moins d'une minute) et découvrez les parfums ISAAC PARADISE DE PARFUM qui vous correspondent. Livraison 58 wilayas, paiement à la livraison.",
      },
      { property: "og:title", content: "Trouvez votre parfum — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content: "Un assistant simple pour choisir votre parfum parmi notre collection.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isaacparfum.online/finder" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/finder" }],
  }),
  component: FinderPage,
});

type Mood = "fresh" | "sweet" | "woody" | "floral" | "any";
type Occ = "day" | "night" | "any";

// Keyword families matched against existing product data only (notes + category).
const MOOD_KEYWORDS: Record<Exclude<Mood, "any">, string[]> = {
  fresh: [
    "citrus",
    "agrume",
    "حمضي",
    "bergamot",
    "برغموت",
    "lemon",
    "ليمون",
    "marine",
    "aquatic",
    "بحري",
    "منعش",
    "fresh",
    "mint",
    "نعناع",
    "lavande",
    "لافندر",
    "green",
    "pamplemousse",
    "orange",
  ],
  sweet: [
    "vanille",
    "vanilla",
    "فانيليا",
    "caramel",
    "كراميل",
    "sugar",
    "سكر",
    "gourmand",
    "حلو",
    "miel",
    "honey",
    "عسل",
    "tonka",
    "praline",
    "chocolat",
    "شوكولا",
  ],
  woody: [
    "oud",
    "عود",
    "bois",
    "wood",
    "خشب",
    "santal",
    "صندل",
    "cedre",
    "cedar",
    "أرز",
    "musc",
    "musk",
    "مسك",
    "amber",
    "عنبر",
    "ambre",
    "cuir",
    "leather",
    "جلد",
    "tabac",
    "patchouli",
  ],
  floral: [
    "rose",
    "ورد",
    "jasmin",
    "ياسمين",
    "fleur",
    "floral",
    "زهر",
    "زهري",
    "iris",
    "peony",
    "pivoine",
    "tubereuse",
    "lys",
    "orange blossom",
    "زهر البرتقال",
  ],
};

function haystack(p: Product) {
  return [p.category, ...(p.notes_top ?? []), ...(p.notes_heart ?? []), ...(p.notes_base ?? [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function scoreProduct(p: Product, a: { who: string; mood: Mood; occ: Occ; max?: number }) {
  let score = 0;
  // Audience — real field
  if (a.who !== "any") {
    if (p.gender === a.who) score += 3;
    else if (p.gender === "unisex") score += 2;
    else return -1; // wrong audience, exclude
  }
  // Mood — only from existing notes/category text
  if (a.mood !== "any") {
    const hay = haystack(p);
    const hits = MOOD_KEYWORDS[a.mood].filter((k) => hay.includes(k)).length;
    score += Math.min(hits, 3) * 2;
  }
  // Occasion: evening favours base-heavy/oud-woody, day favours fresh — derived from notes only
  if (a.occ !== "any") {
    const hay = haystack(p);
    const night = MOOD_KEYWORDS.woody.concat(MOOD_KEYWORDS.sweet).some((k) => hay.includes(k));
    const day = MOOD_KEYWORDS.fresh.concat(MOOD_KEYWORDS.floral).some((k) => hay.includes(k));
    if (a.occ === "night" && night) score += 2;
    if (a.occ === "day" && day) score += 2;
  }
  if (a.max != null && Number(p.price) > a.max) return -1;
  if (p.featured) score += 1;
  if (p.stock > 0) score += 1;
  return score;
}

function FinderPage() {
  const { lang } = useLang();
  const { data: products, isLoading } = useProducts();
  const [step, setStep] = React.useState(0);
  const [who, setWho] = React.useState("any");
  const [mood, setMood] = React.useState<Mood>("any");
  const [occ, setOcc] = React.useState<Occ>("any");
  const [max, setMax] = React.useState<number | undefined>(undefined);

  const budgets = React.useMemo(() => {
    const prices = (products ?? [])
      .map((p) => Number(p.price))
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => a - b);
    if (prices.length < 2) return [];
    const mid = prices[Math.floor(prices.length / 2)];
    const high = prices[prices.length - 1];
    return [...new Set([mid, high])];
  }, [products]);

  const scored = React.useMemo(() => {
    if (!products) return [];
    return products
      .map((p) => ({ p, s: scoreProduct(p, { who, mood, occ, max }) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s);
  }, [products, who, mood, occ, max]);

  // Exact-ish matches first; if nothing matched the taste/budget, fall back to
  // the closest available products (audience only) instead of an empty page.
  const results = scored.slice(0, 4).map((x) => x.p);
  const fallback = React.useMemo(() => {
    if (results.length > 0 || !products) return [];
    return products
      .filter((p) => (who === "any" ? true : p.gender === who || p.gender === "unisex"))
      .sort((a, b) => Number(b.featured) - Number(a.featured) || Number(a.price) - Number(b.price))
      .slice(0, 4);
  }, [products, who, results.length]);

  const shown = results.length > 0 ? results : fallback;

  const steps: Array<{
    title: string;
    options: Array<{ v: string; label: string }>;
    value: string;
    set: (v: string) => void;
  }> = [
    {
      title: tr("finder_q_for", lang),
      value: who,
      set: (v) => setWho(v),
      options: [
        { v: "men", label: tr("nav_men", lang) },
        { v: "women", label: tr("nav_women", lang) },
        { v: "unisex", label: tr("nav_unisex", lang) },
        { v: "any", label: tr("all", lang) },
      ],
    },
    {
      title: tr("finder_q_mood", lang),
      value: mood,
      set: (v) => setMood(v as Mood),
      options: [
        { v: "fresh", label: tr("finder_mood_fresh", lang) },
        { v: "sweet", label: tr("finder_mood_sweet", lang) },
        { v: "woody", label: tr("finder_mood_woody", lang) },
        { v: "floral", label: tr("finder_mood_floral", lang) },
        { v: "any", label: tr("finder_mood_any", lang) },
      ],
    },
    {
      title: tr("finder_q_occasion", lang),
      value: occ,
      set: (v) => setOcc(v as Occ),
      options: [
        { v: "day", label: tr("finder_occ_day", lang) },
        { v: "night", label: tr("finder_occ_night", lang) },
        { v: "any", label: tr("finder_occ_any", lang) },
      ],
    },
    ...(budgets.length > 0
      ? [
          {
            title: tr("finder_q_budget", lang),
            value: max == null ? "any" : String(max),
            set: (v: string) => setMax(v === "any" ? undefined : Number(v)),
            options: [
              ...budgets.map((b) => ({ v: String(b), label: `≤ ${formatDZD(b, lang)}` })),
              { v: "any", label: tr("finder_budget_any", lang) },
            ],
          },
        ]
      : []),
  ];

  const isResult = step >= steps.length;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 md:px-8 py-10 md:py-16">
      <div className="text-center mb-8 md:mb-12">
        <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3 inline-flex items-center gap-2 justify-center">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {tr("finder_title", lang)}
        </p>
        <h1 className="font-serif text-3xl md:text-5xl mb-3">{tr("home_guide_title", lang)}</h1>
        <p className="text-ivory/70 text-sm md:text-base max-w-lg mx-auto">
          {tr("finder_sub", lang)}
        </p>
      </div>

      {!isResult ? (
        <section className="bg-charcoal border border-gold/10 p-5 sm:p-8">
          <div className="flex items-center gap-2 mb-6">
            {steps.map((_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`h-1 flex-1 ${i <= step ? "bg-gold" : "bg-gold/20"}`}
              />
            ))}
          </div>
          <p className="text-[11px] uppercase tracking-widest text-ivory/50 mb-2">
            {tr("finder_step", lang)} {step + 1}/{steps.length}
          </p>
          <h2 className="font-serif text-2xl md:text-3xl mb-6">{steps[step].title}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {steps[step].options.map((o) => {
              const active = steps[step].value === o.v;
              return (
                <button
                  key={o.v}
                  onClick={() => {
                    steps[step].set(o.v);
                    setStep((s) => s + 1);
                  }}
                  className={`w-full text-start px-5 py-4 border text-sm transition min-h-[56px] ${
                    active
                      ? "border-gold bg-gold/15 text-ivory"
                      : "border-gold/20 text-ivory/90 hover:border-gold hover:bg-gold/5"
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>

          {step > 0 && (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-ivory/70 hover:text-gold"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              {tr("finder_back", lang)}
            </button>
          )}
        </section>
      ) : (
        <section>
          <h2 className="font-serif text-2xl md:text-3xl mb-6 text-center">
            {tr("finder_result_title", lang)}
          </h2>
          {isLoading ? (
            <p className="text-center py-16 text-ivory/40">…</p>
          ) : shown.length > 0 ? (
            <>
              {results.length === 0 && (
                <p className="text-center text-ivory/60 text-sm mb-4">{tr("finder_close", lang)}</p>
              )}
              <ul className="space-y-4">
                {shown.map((p) => {
                  const name = localizedName(p, lang);
                  const img = p.images?.[0];
                  const fams = productFamilies(p);
                  return (
                    <li key={p.id}>
                      <Link
                        to="/products/$slug"
                        params={{ slug: p.slug }}
                        className="flex items-center gap-4 bg-charcoal border border-gold/10 hover:border-gold transition p-3 sm:p-4"
                      >
                        <div className="size-20 sm:size-24 shrink-0 bg-onyx overflow-hidden">
                          {img ? (
                            <img
                              src={img}
                              alt={name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full grid place-items-center font-serif text-ivory/30">
                              {name.slice(0, 2)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-serif text-lg sm:text-xl truncate">{name}</h3>
                          <p className="text-[10px] uppercase tracking-widest text-ivory/55 truncate">
                            {[
                              AUDIENCE_LABEL[p.gender][lang],
                              ...fams.map((f) => FAMILY_LABEL[f][lang]),
                              p.size_ml
                                ? lang === "ar"
                                  ? `${p.size_ml} مل`
                                  : `${p.size_ml} ml`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          <p className="text-gold font-bold mt-1">
                            {formatDZD(Number(p.price), lang)}
                          </p>
                        </div>
                        <ArrowRight
                          className="size-4 text-ivory/40 rtl:rotate-180"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-center py-10 text-ivory/60">{tr("finder_none", lang)}</p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <button
              onClick={() => setStep(0)}
              className="border border-gold/25 text-ivory px-8 py-4 text-xs font-bold uppercase tracking-widest hover:border-gold hover:text-gold hover:bg-gold/5 transition"
            >
              {tr("finder_restart", lang)}
            </button>
            <Link
              to="/shop"
              className="btn-gold px-8 py-4 text-xs font-bold uppercase tracking-widest text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
            >
              {tr("nav_shop", lang)}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
