import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Truck, ShieldCheck, Sun, BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";
import { waLink } from "@/lib/brand";

const CATEGORY = "Lunettes de soleil";
const PRICE = 2000;
const URL = "https://isaacparfum.online/lunettes";
const TITLE = "Lunettes de soleil unisexes 2000 DZD — ISAAC PARADISE DE PARFUM";
const DESC =
  "Lunettes de soleil unisexes à 2000 DZD, verres UV400, style dark & gold. Livraison dans les 58 wilayas, paiement à la livraison.";

export const Route = createFileRoute("/lunettes")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:image", content: "https://isaacparfum.online/lunettes/aurum.jpg" },
      { property: "og:image:alt", content: "Lunettes de soleil unisexes ISAAC PARADISE DE PARFUM" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
      { name: "twitter:image", content: "https://isaacparfum.online/lunettes/aurum.jpg" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: SunglassesPage,
});

function useSunglasses() {
  return useQuery({
    queryKey: ["sunglasses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .eq("category", CATEGORY)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Product[];
    },
  });
}

function SunglassesPage() {
  const { lang } = useLang();
  const { data, isLoading, isError, refetch } = useSunglasses();
  const items = data ?? [];

  const t = {
    kicker:
      lang === "ar" ? "مجموعة جديدة" : lang === "fr" ? "Nouvelle collection" : "New collection",
    title:
      lang === "ar"
        ? "نظارات شمسية للجنسين"
        : lang === "fr"
          ? "Lunettes de soleil unisexes"
          : "Unisex sunglasses",
    sub:
      lang === "ar"
        ? "سعر موحّد لكل الموديلات — حماية UV400 وتصميم أنيق يناسب الرجال والنساء."
        : lang === "fr"
          ? "Un prix unique pour tous les modèles — protection UV400 et style élégant, pour homme et femme."
          : "One price for every model — UV400 protection and an elegant unisex design.",
    priceLabel: lang === "ar" ? "سعر موحّد" : lang === "fr" ? "Prix unique" : "Single price",
    empty:
      lang === "ar"
        ? "المجموعة قادمة قريبًا."
        : lang === "fr"
          ? "La collection arrive très bientôt."
          : "Collection coming soon.",
    wa:
      lang === "ar"
        ? "اسأل عبر واتساب"
        : lang === "fr"
          ? "Demander sur WhatsApp"
          : "Ask on WhatsApp",
  };

  const trust = [
    {
      Icon: Sun,
      text: lang === "ar" ? "حماية UV400" : lang === "fr" ? "Protection UV400" : "UV400 protection",
    },
    { Icon: Truck, text: tr("trust_all_dz", lang) },
    { Icon: ShieldCheck, text: tr("trust_check_now", lang) },
    { Icon: BadgeCheck, text: tr("trust_authentic", lang) },
  ];

  return (
    <div className="lux-dark text-ivory">
      <section className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 pt-10 pb-8 md:pt-16">
        <nav aria-label="breadcrumb" className="mb-5">
          <ol className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-ivory/55">
            <li>
              <Link to="/" className="hover:text-gold transition">
                {tr("nav_home", lang)}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-gold" aria-current="page">
              {t.title}
            </li>
          </ol>
        </nav>

        <p className="text-gold text-[11px] uppercase tracking-[0.35em] mb-3">{t.kicker}</p>
        <h1 className="font-serif text-3xl sm:text-4xl md:text-6xl mb-4">{t.title}</h1>
        <p className="text-ivory/75 max-w-2xl leading-relaxed">{t.sub}</p>

        <div className="mt-6 inline-flex items-baseline gap-3 border border-gold/30 bg-ivory/[0.04] px-5 py-3">
          <span className="text-[10px] uppercase tracking-[0.25em] text-ivory/60">
            {t.priceLabel}
          </span>
          <span className="text-2xl md:text-3xl font-bold text-gold">{formatDZD(PRICE, lang)}</span>
        </div>

        <ul className="mt-6 flex flex-wrap gap-3">
          {trust.map(({ Icon, text }) => (
            <li
              key={text}
              className="flex items-center gap-2 border border-gold/20 bg-ivory/[0.03] px-3 py-2 text-xs text-ivory/85"
            >
              <Icon className="size-4 text-gold shrink-0" aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-6 md:px-8 pb-20">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square bg-ivory/[0.05] border border-gold/10 animate-pulse"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="py-16 text-center">
            <p className="text-ivory/70 mb-4">{tr("error_products", lang)}</p>
            <button
              onClick={() => refetch()}
              className="btn-gold px-6 py-3 text-xs uppercase tracking-widest font-bold"
            >
              {tr("retry", lang)}
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-ivory/70 mb-4">{t.empty}</p>
            <a
              href={waLink(t.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold inline-block px-6 py-3 text-xs uppercase tracking-widest font-bold"
            >
              {t.wa}
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
