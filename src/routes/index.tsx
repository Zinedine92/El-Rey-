import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useLang, useCart, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useAllVariants, variantPriceRange } from "@/lib/variants";
import { useProducts, localizedName, type Product } from "@/lib/products";
import { BRAND, waLink } from "@/lib/brand";
import heroImg from "@/assets/hero.jpg";
import { TrendingRow } from "@/components/TrendingRow";
import { QuickFinder } from "@/components/QuickFinder";
import {
  Sparkles,
  Gem,
  Truck,
  ShieldCheck,
  CreditCard,
  MapPinned,
  Clock,
  MessageCircle,
  ShoppingBag,
  Plus,
  Minus,
} from "lucide-react";
import * as React from "react";
import { optimizedImage, optimizedSrcSet } from "@/lib/image";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ISAAC PARADISE DE PARFUM — Parfums de luxe en Algérie" },
      {
        name: "description",
        content:
          "ISAAC PARADISE DE PARFUM : parfums homme et femme de luxe en Algérie (Creed, YSL, Prada, Givenchy…). Achat en ligne, livraison 58 wilayas, paiement à la livraison.",
      },
      {
        name: "keywords",
        content:
          "parfum Algérie, parfum homme luxe, parfum femme luxe, acheter parfum en ligne Algérie, عطور الجزائر, عطور رجالية, عطور نسائية, ISAAC PARADISE DE PARFUM",
      },
      { property: "og:title", content: "ISAAC PARADISE DE PARFUM — Parfums de luxe en Algérie" },
      {
        property: "og:description",
        content:
          "ISAAC PARADISE DE PARFUM : parfums homme et femme de luxe en Algérie (Creed, YSL, Prada, Givenchy…). Achat en ligne, livraison 58 wilayas, paiement à la livraison.",
      },
      { property: "og:url", content: "https://isaacparfum.online/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "twitter:title",
        content: "ISAAC PARADISE DE PARFUM — Parfums de luxe en Algérie",
      },
      {
        name: "twitter:description",
        content:
          "Maison de haute parfumerie en Algérie. Livraison 58 wilayas, paiement à la livraison.",
      },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          inLanguage: "ar",
          mainEntity: [
            {
              "@type": "Question",
              name: "هل توصلون إلى كل ولايات الجزائر؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "نعم، نوصل إلى 58 ولاية مع الدفع عند الاستلام.",
              },
            },
            {
              "@type": "Question",
              name: "كم تستغرق مدة التوصيل؟",
              acceptedAnswer: { "@type": "Answer", text: "بين 24 و 72 ساعة حسب الولاية." },
            },
            {
              "@type": "Question",
              name: "هل العطور أصلية؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "جميع عطورنا أصلية 100% ومضمونة وذات ثبات طويل.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data: featured, isLoading: loadingFeatured } = useProducts({ featured: true });
  const { data: all, isLoading: loadingAll } = useProducts();
  // Fall back to the newest products when nothing is flagged as featured,
  // so the homepage never shows an empty grid.
  const list = (featured && featured.length > 0 ? featured : (all ?? [])).slice(0, 6);

  return (
    <>
      <Hero />
      <TrustStrip />
      <GuideSection />
      <Featured products={list} loading={loadingFeatured || loadingAll} />
      <TrendingRow />
      <QuickFinder />

      <WhyChoose />
      <DeliveryPayment />
      <WhatsAppSection />
      <FaqPreview />
    </>
  );
}

/* ---------- Hero ---------- */
function Hero() {
  const { lang } = useLang();
  // Only facts that exist in the system are shown — no invented numbers.
  const facts = [
    { Icon: MapPinned, v: "58", l: tr("fact_wilayas", lang) },
    { Icon: CreditCard, v: null, l: tr("trust_cod", lang) },
    { Icon: ShieldCheck, v: null, l: tr("trust_authentic", lang) },
  ];
  return (
    <header className="relative min-h-[62vh] md:min-h-[88vh] overflow-hidden bg-obsidian flex items-center py-10 md:py-0">
      <img
        src={heroImg}
        alt="ISAAC PARADISE DE PARFUM — flacon de parfum de luxe"
        width={1920}
        height={1080}
        fetchPriority="high"
        className="absolute inset-0 w-full h-full object-cover object-[70%_center] brightness-[1.32] contrast-[1.05] saturate-[1.06]"
      />
      {/* Readability overlays: single directional scrim so the bottle stays luminous */}
      <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/20 md:bg-gradient-to-l md:from-obsidian/92 md:via-obsidian/45 md:to-transparent" />

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_45%,rgba(201,174,124,0.10),transparent_60%)]" />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 md:px-8 w-full text-center md:text-start">
        <div className="max-w-2xl mx-auto md:mx-0 text-ivory animate-fade-up">
          <div className="flex items-center gap-3 justify-center md:justify-start mb-3 md:mb-7">
            <span className="hidden md:block w-12 gold-rule" />
            <span className="eyebrow text-gold-soft">{tr("tagline", lang)}</span>
          </div>

          <h1 className="font-serif font-bold leading-[1.08] mb-3 md:mb-7 tracking-tight text-[2rem] sm:text-4xl md:text-6xl text-ivory drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
            <span className="text-gradient-gold">{tr("hero_headline", lang)}</span>
            <span className="sr-only">
              {" "}
              — ISAAC PARADISE DE PARFUM, Maison de Haute Parfumerie en Algérie
            </span>
          </h1>

          <p className="text-ivory/90 text-[15px] sm:text-base md:text-xl mb-6 md:mb-10 max-w-xl mx-auto md:mx-0 leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.7)]">
            {tr("hero_lead", lang)}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center md:justify-start mb-6 md:mb-12">
            <Link
              to="/shop"
              className="btn-gold inline-flex items-center justify-center gap-2 px-9 py-4 min-h-[54px] text-xs font-bold uppercase tracking-widest"
            >
              <ShoppingBag className="size-4" />
              {tr("cta_shop_now", lang)}
            </Link>
            <Link
              to="/finder"
              className="inline-flex items-center justify-center gap-2 border border-gold/40 bg-obsidian/40 text-ivory px-9 py-4 min-h-[54px] text-xs font-bold uppercase tracking-widest hover:border-gold hover:text-gold hover:bg-gold/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold transition-all backdrop-blur-sm"
            >
              <Sparkles className="size-4" aria-hidden="true" />
              {tr("finder_cta", lang)}
            </Link>
          </div>

          <ul className="grid grid-cols-3 gap-2 sm:gap-4 max-w-md mx-auto md:mx-0 border-t border-gold/20 pt-4">
            {facts.map(({ Icon, v, l }) => (
              <li
                key={l}
                className="min-w-0 flex flex-col sm:flex-row items-center gap-1 sm:gap-2 text-center sm:text-start md:justify-start"
              >
                <Icon className="size-4 text-gold shrink-0" aria-hidden="true" />
                <span className="min-w-0 text-[11px] leading-tight text-ivory/90">
                  {v && <span className="font-serif text-base text-gold me-1">{v}</span>}
                  {l}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <span className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.4em] text-ivory/40 hidden md:block">
        {tr("scroll_hint", lang)}
      </span>
    </header>
  );
}

/* ---------- Guide / fragrance finder entry ---------- */
function GuideSection() {
  const { lang } = useLang();
  return (
    <section className="lux-dark text-ivory py-16 md:py-24 border-y border-gold/15">
      <div className="max-w-4xl mx-auto px-5 sm:px-6 md:px-8 text-center">
        <p className="eyebrow text-gold-soft mb-4 inline-flex items-center gap-2">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {tr("finder_title", lang)}
        </p>
        <h2 className="font-serif text-3xl md:text-5xl mb-4 text-ivory">
          {tr("home_guide_title", lang)}
        </h2>
        <span className="block w-24 h-px mx-auto mb-5 gold-rule" />
        <p className="text-ivory/75 max-w-xl mx-auto mb-8 leading-relaxed">
          {tr("home_guide_sub", lang)}
        </p>
        <Link
          to="/finder"
          className="btn-gold inline-flex items-center justify-center gap-2 px-9 py-4 text-xs font-bold uppercase tracking-widest min-h-[56px]"
        >
          {tr("finder_cta", lang)}
        </Link>
      </div>
    </section>
  );
}

/* ---------- Trust strip ---------- */

function TrustStrip() {
  const { lang } = useLang();
  const items = [
    { Icon: CreditCard, label: tr("trust_cod", lang) },
    { Icon: Truck, label: tr("trust_ship", lang) },
    { Icon: ShieldCheck, label: tr("trust_auth", lang) },
    { Icon: MessageCircle, label: tr("trust_support", lang) },
  ];
  return (
    <>
      {/* Mobile: scrolling marquee. Desktop: static grid */}
      <div className="bg-charcoal text-ivory/80 border-y border-gold/15 overflow-hidden">
        <div className="hidden md:grid max-w-7xl mx-auto px-4 py-5 grid-cols-4 gap-4">
          {items.map(({ Icon, label }, i) => (
            <div
              key={i}
              className="flex items-center justify-center gap-2 text-xs uppercase tracking-widest"
            >
              <Icon className="size-4 text-gold shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
            </div>
          ))}
        </div>
        <div className="md:hidden py-4">
          <div className="flex w-max animate-marquee gap-8 pe-8">
            {[...items, ...items].map(({ Icon, label }, i) => (
              <div
                key={i}
                className="flex items-center gap-2 text-[11px] uppercase tracking-widest whitespace-nowrap"
              >
                <Icon className="size-4 text-gold shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Best sellers with Add to Cart ---------- */
function Featured({ products, loading }: { products: Product[]; loading?: boolean }) {
  const { lang } = useLang();
  return (
    <section className="relative max-w-7xl mx-auto px-6 md:px-8 py-20 md:py-28">
      <div className="text-center mb-14">
        <div className="flex items-center justify-center gap-3 mb-4">
          <span className="w-10 hairline-gold" />
          <span className="eyebrow text-gold">{tr("featured", lang)}</span>
          <span className="w-10 hairline-gold" />
        </div>
        <h2 className="font-serif text-3xl md:text-5xl mb-3">{tr("bestsellers_title", lang)}</h2>
        <p className="text-ivory/70 max-w-xl mx-auto leading-relaxed">
          {tr("bestsellers_sub", lang)}
        </p>
      </div>

      {products.length === 0 && loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-charcoal border border-gold/5">
              <div className="aspect-[4/5] bg-ivory/10" />
              <div className="p-6 space-y-3">
                <div className="h-4 w-2/3 bg-ivory/10" />
                <div className="h-3 w-1/3 bg-ivory/10" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {products.map((p, i) => (
            <FeaturedCard key={p.id} product={p} rank={i} />
          ))}
        </div>
      )}

      <div className="text-center mt-14">
        <Link
          to="/shop"
          className="group inline-flex items-center gap-3 btn-gold px-10 py-4 text-xs font-bold uppercase tracking-widest focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
        >
          {tr("nav_shop", lang)}
          <span className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">
            →
          </span>
        </Link>
      </div>
    </section>
  );
}

function FeaturedCard({ product, rank = 0 }: { product: Product; rank?: number }) {
  const { lang } = useLang();
  const { add } = useCart();
  const navigate = useNavigate();
  const name = localizedName(product, lang);
  const img = product.images?.[0];
  const { data: variantMap } = useAllVariants();
  const variants = variantMap?.get(product.id) ?? [];
  const range = variantPriceRange(variants);
  const soldOut = variants.length > 0 ? !variants.some((v) => v.stock > 0) : product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5 && variants.length === 0;
  const discount =
    product.compare_at_price && Number(product.compare_at_price) > Number(product.price)
      ? Math.round((1 - Number(product.price) / Number(product.compare_at_price)) * 100)
      : 0;

  const addToCart = () => {
    // Products with sizes must be configured on the product page first.
    if (variants.length > 0) {
      navigate({ to: "/products/$slug", params: { slug: product.slug } });
      return;
    }
    add({
      product_id: product.id,
      slug: product.slug,
      name,
      price: Number(product.price),
      image: img,
      size_ml: product.size_ml,
      variant_id: null,
      variant_label: null,
    });
  };

  return (
    <article className="group lux-card border border-gold/5 hover:border-gold/40 flex flex-col">
      <Link
        to="/products/$slug"
        params={{ slug: product.slug }}
        className="block relative aspect-[4/5] overflow-hidden bg-charcoal"
      >
        {img ? (
          <img
            src={optimizedImage(img, 600)}
            srcSet={optimizedSrcSet(img, [400, 600, 900])}
            sizes="(min-width: 1024px) 25vw, 50vw"
            width={600}
            height={750}
            alt={name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full grid place-items-center">
            <span className="font-serif text-5xl text-ivory/30">{name.slice(0, 2)}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {rank < 3 && (
            <span className="btn-gold text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold shadow-sm">
              {tr("badge_best", lang)}
            </span>
          )}
          {discount > 0 && (
            <span className="bg-red-600 text-white text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold">
              -{discount}%
            </span>
          )}
        </div>
        {lowStock && (
          <span className="absolute top-3 end-3 bg-obsidian/85 text-gold text-[10px] px-2.5 py-1 uppercase tracking-tighter font-bold backdrop-blur-sm">
            {tr("badge_limited", lang)}
          </span>
        )}

        <span className="absolute bottom-0 inset-x-0 translate-y-full group-hover:translate-y-0 transition-transform duration-500 bg-ivory/95 text-obsidian text-[10px] uppercase tracking-[0.25em] py-3 text-center font-bold hidden md:block">
          {tr("view_details", lang)}
        </span>
      </Link>

      <div className="p-5 md:p-6 flex flex-col flex-1">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
          <h3 className="font-serif text-xl md:text-2xl mb-1 group-hover:text-gold transition">
            {name}
          </h3>
        </Link>
        {product.notes_top && product.notes_top.length > 0 ? (
          <p className="text-[10px] text-ivory/40 uppercase tracking-[0.2em] mb-3 truncate">
            {product.notes_top.slice(0, 3).join(" · ")}
          </p>
        ) : variants.length > 1 ? (
          <p className="text-[10px] text-gold/70 uppercase tracking-widest mb-3">
            {variants.map((v) => `${v.size_ml}ml`).join(" · ")}
          </p>
        ) : product.size_ml ? (
          <p className="text-[10px] text-ivory/40 uppercase tracking-widest mb-3">
            {product.size_ml}ml
          </p>
        ) : null}

        <div className="flex items-baseline gap-2 mb-5">
          <span className="text-xl font-bold text-gold">
            {range
              ? range.min === range.max
                ? formatDZD(range.min, lang)
                : `${lang === "ar" ? "من" : lang === "fr" ? "dès" : "from"} ${formatDZD(range.min, lang)}`
              : formatDZD(Number(product.price), lang)}
          </span>
          {discount > 0 && (
            <span className="text-sm text-ivory/40 line-through">
              {formatDZD(Number(product.compare_at_price), lang)}
            </span>
          )}
        </div>

        <div className="mt-auto space-y-2">
          <button
            onClick={() => {
              if (soldOut) {
                toast.error(tr("out_of_stock_alert", lang));
                return;
              }
              addToCart();
              navigate({ to: "/checkout" });
            }}
            className="btn-gold w-full py-3.5 text-xs font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            {soldOut ? tr("out_of_stock_short", lang) : tr("buy_now", lang)}
          </button>
          <button
            onClick={() => {
              addToCart();
              toast.success(tr("in_cart", lang));
            }}
            disabled={soldOut}
            className="w-full border border-gold/15 text-ivory py-3 text-xs font-bold uppercase tracking-widest hover:border-gold hover:text-gold transition disabled:opacity-40"
          >
            {tr("add_to_cart", lang)}
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------- Why choose us ---------- */
function WhyChoose() {
  const { lang } = useLang();
  const items = [
    { Icon: Sparkles, t: "why_1_t", d: "why_1_d" },
    { Icon: Gem, t: "why_2_t", d: "why_2_d" },
    { Icon: Truck, t: "why_3_t", d: "why_3_d" },
    { Icon: ShieldCheck, t: "why_4_t", d: "why_4_d" },
  ] as const;
  return (
    <section className="relative lux-dark text-ivory py-20 md:py-28 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgba(201,174,124,0.10),transparent_55%)]" />
      <div className="relative max-w-7xl mx-auto px-6 md:px-8">
        <div className="text-center mb-14">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="w-10 hairline-gold" />
            <span className="eyebrow text-gold">{tr("why_sub", lang)}</span>
            <span className="w-10 hairline-gold" />
          </div>
          <h2 className="font-serif text-3xl md:text-5xl">{tr("why_title", lang)}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-gold/15">
          {items.map(({ Icon, t, d }, i) => (
            <div key={i} className="bg-onyx p-7 md:p-8 hover:bg-charcoal transition group relative">
              <span
                aria-hidden="true"
                className="absolute top-6 end-6 font-serif text-4xl text-white/5 group-hover:text-gold/20 transition"
              >
                0{i + 1}
              </span>
              <div className="size-12 grid place-items-center border border-gold/40 text-gold mb-6 group-hover:bg-gold group-hover:text-obsidian transition">
                <Icon className="size-5" strokeWidth={1.6} />
              </div>
              <h3 className="font-serif text-xl mb-2">{tr(t, lang)}</h3>
              <p className="text-sm text-ivory/70 leading-relaxed">{tr(d, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Delivery & payment ---------- */
function DeliveryPayment() {
  const { lang } = useLang();
  const items = [
    { Icon: CreditCard, t: "cod_title", d: "cod_desc" },
    { Icon: MapPinned, t: "nationwide_title", d: "nationwide_desc" },
    { Icon: Clock, t: "eta_title", d: "eta_desc" },
  ] as const;
  return (
    <section className="bg-charcoal border-y border-gold/5 py-20 md:py-24">
      <div className="max-w-7xl mx-auto px-6 md:px-8">
        <div className="text-center mb-14">
          <p className="text-gold text-[11px] uppercase tracking-[0.4em] mb-3">
            {tr("delivery_title", lang)}
          </p>
          <h2 className="font-serif text-3xl md:text-5xl">{tr("delivery_title", lang)}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map(({ Icon, t, d }, i) => (
            <div
              key={i}
              className="bg-onyx p-8 border border-gold/10 text-center hover:border-gold/50 transition"
            >
              <Icon className="size-10 mx-auto mb-5 text-gold" strokeWidth={1.5} />
              <h3 className="font-serif text-xl mb-2">{tr(t, lang)}</h3>
              <p className="text-sm text-ivory/60 leading-relaxed">{tr(d, lang)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- WhatsApp section ---------- */
function WhatsAppSection() {
  const { lang } = useLang();
  return (
    <section className="lux-dark text-ivory py-16 md:py-20 border-t border-gold/15">
      <div className="max-w-4xl mx-auto px-6 md:px-8 text-center">
        <div className="size-16 rounded-full bg-[#25D366] grid place-items-center mx-auto mb-6">
          <MessageCircle className="size-8" />
        </div>
        <h2 className="font-serif text-3xl md:text-4xl mb-4">{tr("wa_title", lang)}</h2>
        <p className="text-ivory/75 mb-8 max-w-xl mx-auto leading-relaxed">{tr("wa_desc", lang)}</p>
        <a
          href={waLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-3 bg-[#25D366] hover:bg-[#1ebe5c] text-obsidian px-8 py-4 text-sm font-bold uppercase tracking-widest transition"
        >
          <MessageCircle className="size-5" />
          {tr("wa_cta", lang)}
        </a>
        <p className="mt-4 text-xs text-ivory/70">{BRAND.phone}</p>
      </div>
    </section>
  );
}

/* ---------- FAQ preview ---------- */
function FaqPreview() {
  const { lang } = useLang();
  const items = [
    { q: "faq_q1", a: "faq_a1" },
    { q: "faq_q2", a: "faq_a2" },
    { q: "faq_q3", a: "faq_a3" },
  ] as const;
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <section className="max-w-3xl mx-auto px-6 md:px-8 py-20 md:py-28">
      <div className="text-center mb-12">
        <p className="text-gold text-[11px] uppercase tracking-[0.4em] mb-3">FAQ</p>
        <h2 className="font-serif text-3xl md:text-5xl">{tr("faq_title", lang)}</h2>
      </div>
      <div className="divide-y divide-gold/10 border-y border-gold/10">
        {items.map((it, i) => {
          const isOpen = open === i;
          return (
            <div key={i}>
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                className="w-full flex items-center justify-between text-start py-5 hover:text-gold transition"
              >
                <span className="font-serif text-lg">{tr(it.q, lang)}</span>
                {isOpen ? (
                  <Minus className="size-5 text-gold shrink-0" />
                ) : (
                  <Plus className="size-5 text-gold shrink-0" />
                )}
              </button>
              {isOpen && (
                <p className="text-ivory/70 leading-relaxed pb-6 animate-fade-up">
                  {tr(it.a, lang)}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="text-center mt-8">
        <Link
          to="/faq"
          className="text-xs uppercase tracking-widest border-b border-gold/30 pb-1 hover:border-gold hover:text-gold"
        >
          {tr("nav_faq", lang)} →
        </Link>
      </div>
    </section>
  );
}
