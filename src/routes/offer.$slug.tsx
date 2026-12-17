import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import * as React from "react";
import { z } from "zod";
import { buildProductJsonLd } from "@/lib/product-schema";
import { toast } from "sonner";
import {
  ShieldCheck,
  Truck,
  Banknote,
  Sparkles,
  Clock,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Flame,
  Award,
  Heart,
  Wind,
  Crown,
  ChevronDown,
  X,
  Phone,
} from "lucide-react";
import { useLang, formatDZD } from "@/lib/store";
import { useProduct, localizedName, localizedDesc } from "@/lib/products";
import { WILAYAS, wilayaByCode } from "@/lib/wilayas";
import { createOrder } from "@/lib/orders.functions";
import { appendOrderToSheet } from "@/lib/sheets.functions";
import { track, CURRENCY, itemPayload } from "@/lib/analytics";
import { createEventOnceGuard } from "@/lib/tracking-runtime";
import { BRAND, waLink } from "@/lib/brand";
import { supabase } from "@/integrations/supabase/client";
import { SizeSelector } from "@/components/SizeSelector";
import {
  useProductVariants,
  defaultVariant,
  variantLabel,
  type ProductVariant,
} from "@/lib/variants";

export const Route = createFileRoute("/offer/$slug")({
  validateSearch: z.object({ v: z.string().optional() }),
  loader: async ({ params }) => {
    const { data } = await supabase
      .from("products")
      .select(
        "slug,name_ar,name_fr,name_en,description_ar,description_fr,description_en,price,compare_at_price,images,stock,brand,size_ml",
      )
      .eq("slug", params.slug)
      .maybeSingle();
    // Unknown slug: return a real 404 rather than an empty offer page.
    if (!data) throw notFound();
    return { product: data };
  },
  head: ({ params, loaderData }) => {
    const p = loaderData?.product;
    const name = p?.name_ar || p?.name_fr || p?.name_en || "عرض حصري";
    const baseDesc =
      p?.description_ar ||
      p?.description_fr ||
      p?.description_en ||
      "عطر فاخر بسعر استثنائي. الدفع عند الاستلام، توصيل لجميع 58 ولاية.";
    const desc = `🔥 ${baseDesc}`.slice(0, 160);
    const url = `https://isaacparfum.online/offer/${params.slug}`;
    const image = p?.images?.[0];
    const title = p
      ? `🔥 ${name} — عرض حصري | ISAAC PARADISE DE PARFUM`
      : `عرض حصري | ISAAC PARADISE DE PARFUM`;

    return {
      meta: [
        { title },
        { name: "description", content: desc },
        {
          name: "keywords",
          content: `عطر, ${p?.brand ?? ""}, ${name}, ISAAC PARADISE DE PARFUM, عطور فاخرة, الجزائر, parfum, ${p?.brand ?? ""}`,
        },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { property: "og:locale", content: "ar_DZ" },
        { property: "og:site_name", content: "ISAAC PARADISE DE PARFUM" },
        ...(image
          ? [
              { property: "og:image", content: image } as const,
              { property: "og:image:alt", content: name } as const,
              { property: "og:image:width", content: "1200" } as const,
              { property: "og:image:height", content: "1200" } as const,
            ]
          : []),
        ...(p
          ? [
              { property: "product:price:amount", content: String(p.price) } as const,
              { property: "product:price:currency", content: "DZD" } as const,
              {
                property: "product:availability",
                content: (p.stock ?? 0) > 0 ? "in stock" : "out of stock",
              } as const,
              ...(p.brand ? [{ property: "product:brand", content: p.brand } as const] : []),
            ]
          : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        ...(image ? [{ name: "twitter:image", content: image } as const] : []),
      ],
      // Landing pages duplicate the product content; consolidate ranking
      // signals on the canonical product page.
      links: [{ rel: "canonical", href: `https://isaacparfum.online/products/${params.slug}` }],
      scripts: p
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify(
                buildProductJsonLd(
                  {
                    slug: p.slug,
                    name,
                    description: baseDesc,
                    images: p.images ?? [],
                    brand: p.brand || "ISAAC PARADISE DE PARFUM",
                    price: p.price,
                    stock: p.stock,
                  },
                  `https://isaacparfum.online/products/${params.slug}`,
                ),
              ),
            },
          ]
        : [],
    };
  },
  component: OfferLanding,
});

const schema = z.object({
  customer_name: z.string().trim().min(2, "الاسم قصير جداً").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^0[5-7][0-9]{8}$/, "رقم الهاتف غير صحيح"),
  wilaya_code: z.string().min(1),
  commune: z.string().trim().min(1, "البلدية مطلوبة").max(120),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  shipping_method: z.enum(["home", "desk"]),
  quantity: z.number().int().min(1).max(10),
});

function OfferLanding() {
  const { slug } = Route.useParams();
  const { lang } = useLang();
  const navigate = useNavigate();
  const { data: product, isLoading } = useProduct(slug);
  const search = Route.useSearch();
  const { data: variants } = useProductVariants(product?.id);
  const hasVariants = (variants?.length ?? 0) > 0;
  const [selected, setSelected] = React.useState<ProductVariant | null>(null);

  React.useEffect(() => {
    if (!variants || variants.length === 0) return;
    setSelected(
      (cur) => cur ?? variants.find((v) => v.id === search.v) ?? defaultVariant(variants),
    );
  }, [variants, search.v]);
  const [submitting, setSubmitting] = React.useState(false);
  const [activeImg, setActiveImg] = React.useState(0);
  const [zoom, setZoom] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const claimEvent = React.useRef(createEventOnceGuard());

  const [form, setForm] = React.useState({
    customer_name: "",
    phone: "",
    wilaya_code: "16",
    commune: "",
    address: "",
    shipping_method: "home" as "home" | "desk",
    quantity: 1,
  });

  const wilaya = wilayaByCode(form.wilaya_code);
  const shippingCost = wilaya ? (form.shipping_method === "home" ? wilaya.home : wilaya.desk) : 0;
  const unitPrice = selected ? Number(selected.price) : product ? Number(product.price) : 0;
  const subtotal = unitPrice * form.quantity;
  const total = subtotal + shippingCost;
  const compareAt = selected ? selected.compare_at_price : (product?.compare_at_price ?? null);
  const savings =
    compareAt && Number(compareAt) > unitPrice
      ? (Number(compareAt) - unitPrice) * form.quantity
      : 0;

  React.useEffect(() => {
    if (!product || !claimEvent.current("view_item", product.id)) return;
    track("view_item", {
      currency: CURRENCY,
      value: Number(product.price),
      items: [itemPayload({
        id: product.id,
        name: localizedName(product, lang),
        brand: product.brand,
        price: Number(product.price),
      })],
    });
  }, [product, lang]);

  const trackFormInteraction = () => {
    if (!product || !claimEvent.current("begin_checkout", product.id)) return;
    track("begin_checkout", {
      currency: CURRENCY,
      value: subtotal,
      items: [itemPayload({
        id: product.id,
        name: localizedName(product, lang),
        brand: product.brand,
        price: unitPrice,
        variant: selected ? variantLabel(selected, lang) : undefined,
        quantity: form.quantity,
      })],
    });
  };

  const scrollToForm = () =>
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (!wilaya) {
      toast.error("اختر ولاية");
      return;
    }
    if (hasVariants && !selected) {
      toast.error("اختر الحجم أولاً");
      return;
    }
    if (selected && selected.stock <= 0) {
      toast.error("هذا الحجم غير متوفر حالياً");
      return;
    }
    setSubmitting(true);
    try {
      const { id, order_number } = await createOrder({
        data: {
          customer_name: parsed.data.customer_name,
          phone: parsed.data.phone,
          wilaya_code: wilaya.code,
          commune: parsed.data.commune,
          address: parsed.data.address || null,
          shipping_method: parsed.data.shipping_method,
          notes: `Landing offer · ${product.slug}`,
          items: [
            {
              product_id: product.id,
              variant_id: selected?.id ?? null,
              quantity: parsed.data.quantity,
            },
          ],
        },
      });
      appendOrderToSheet({ data: { order_id: id } }).catch((err) => console.error(err));

      const purchaseKey = `purchase_tracked_${order_number}`;
      if (!sessionStorage.getItem(purchaseKey)) {
        sessionStorage.setItem(purchaseKey, "1");
        track("purchase", {
          transaction_id: order_number,
          order_id: id,
          order_total: total,
          currency: CURRENCY,
          value: total,
          shipping: shippingCost,
          items: [
            itemPayload({
              id: product.id,
              name,
              price: unitPrice,
              variant: selected ? variantLabel(selected, lang) : undefined,
              quantity: parsed.data.quantity,
            }),
          ],
        });
      }

      navigate({ to: "/order/$number", params: { number: order_number } });
    } catch (err: any) {
      toast.error(err.message || "حدث خطأ، حاول مرة أخرى");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center bg-black text-gold/60 text-sm">…</div>
    );
  }
  if (!product) {
    return (
      <div className="min-h-[60vh] grid place-items-center bg-black text-center px-4">
        <div>
          <h1 className="font-serif text-2xl text-gold mb-3">المنتج غير موجود</h1>
          <Link to="/shop" className="text-gold underline text-sm">
            العودة للمتجر
          </Link>
        </div>
      </div>
    );
  }

  const name = localizedName(product, lang);
  const desc = localizedDesc(product, lang);
  const images = product.images?.length ? product.images : [];
  const hero = images[activeImg] ?? images[0];
  const discountPct =
    compareAt && Number(compareAt) > unitPrice
      ? Math.round(((Number(compareAt) - unitPrice) / Number(compareAt)) * 100)
      : 0;
  const waMsg = `مرحباً، أريد طلب ${name}${selected ? ` (${variantLabel(selected, lang)})` : ""} - ${formatDZD(unitPrice, lang)}`;

  return (
    <div dir="rtl" className="bg-black text-white selection:bg-gold selection:text-black">
      {/* Urgency strip */}
      <div className="bg-gradient-to-r from-gold via-yellow-400 to-gold text-black text-center py-2.5 text-[11px] font-bold tracking-wider flex items-center justify-center gap-2 sticky top-0 z-40 shadow-lg">
        <Flame className="w-3.5 h-3.5 animate-pulse" />
        {discountPct > 0 && <>خصم {discountPct}% · </>}الدفع عند الاستلام
      </div>

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-b from-zinc-950 via-black to-black">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background: "radial-gradient(circle at 50% 0%, rgba(201,168,76,0.4), transparent 60%)",
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 md:px-8 pt-8 pb-12 md:pt-16 grid md:grid-cols-2 gap-8 md:gap-14 items-center">
          {/* Image */}
          <div className="order-2 md:order-1 space-y-3">
            <div className="relative aspect-square bg-gradient-to-br from-zinc-900 to-black border border-gold/20 overflow-hidden rounded-sm group">
              {hero ? (
                <img
                  src={hero}
                  alt={name}
                  onClick={() => setZoom(true)}
                  className="absolute inset-0 w-full h-full object-cover cursor-zoom-in transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-gold/30">
                  <Sparkles className="w-20 h-20" />
                </div>
              )}
              {discountPct > 0 && (
                <div className="absolute top-4 right-4 bg-gold text-black px-3 py-1.5 text-xs font-black tracking-widest shadow-xl">
                  -{discountPct}%
                </div>
              )}
              <div className="absolute top-4 left-4 bg-black/80 backdrop-blur text-gold border border-gold/40 px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase">
                <Crown className="inline w-3 h-3 ms-1" /> فاخر
              </div>
              {images.length > 1 && (
                <>
                  <button
                    aria-label="الصورة السابقة"
                    onClick={() => setActiveImg((i) => (i - 1 + images.length) % images.length)}
                    className="absolute start-2 top-1/2 -translate-y-1/2 grid place-items-center size-9 bg-black/60 border border-gold/30 text-gold hover:bg-gold hover:text-black transition"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    aria-label="الصورة التالية"
                    onClick={() => setActiveImg((i) => (i + 1) % images.length)}
                    className="absolute end-2 top-1/2 -translate-y-1/2 grid place-items-center size-9 bg-black/60 border border-gold/30 text-gold hover:bg-gold hover:text-black transition"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImg(i)}
                    className={`shrink-0 size-16 md:size-20 border-2 transition ${i === activeImg ? "border-gold" : "border-gold/20 opacity-60 hover:opacity-100"}`}
                  >
                    <img
                      src={img}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="order-1 md:order-2 space-y-5">
            <p className="text-gold text-[11px] tracking-[0.4em] uppercase font-bold">
              ISAAC PARADISE DE PARFUM
            </p>
            <h1 className="font-serif text-3xl md:text-5xl leading-tight text-white">{name}</h1>
            <p className="text-base md:text-lg text-gold/90 font-light italic leading-relaxed">
              رائحة فاخرة تجعلك لا تُنسى — توقيع عطر يليق بشخصيتك.
            </p>
            {hasVariants && (
              <div className="mt-5 text-start" dir={lang === "ar" ? "rtl" : "ltr"}>
                <SizeSelector
                  variants={variants ?? []}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelected}
                />
              </div>
            )}
            {!hasVariants && product.size_ml && (
              <p className="text-xs text-white/50 tracking-widest">
                {product.size_ml} مل · Eau de Parfum
              </p>
            )}

            {/* Price */}
            <div className="flex items-end gap-4 pt-2">
              <span className="font-serif text-4xl md:text-5xl text-gold">
                {formatDZD(unitPrice, lang)}
              </span>
              {compareAt && Number(compareAt) > unitPrice && (
                <span className="text-xl text-white/30 line-through pb-1">
                  {formatDZD(Number(compareAt), lang)}
                </span>
              )}
            </div>
            {savings > 0 && (
              <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/30 px-3 py-1.5 text-xs text-gold font-bold">
                <Flame className="w-3.5 h-3.5" /> توفّر {formatDZD(savings, lang)}
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={scrollToForm}
                className="flex-1 bg-gold text-black py-4 px-6 text-sm font-black tracking-widest uppercase hover:bg-yellow-400 transition shadow-2xl shadow-gold/30 hover:scale-[1.02]"
              >
                اطلب الآن
              </button>
              <a
                href={waLink(waMsg)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-[#25D366] text-white py-4 px-5 text-sm font-bold tracking-wide hover:bg-[#1ebe57] transition"
              >
                <MessageCircle className="w-4 h-4" /> واتساب
              </a>
            </div>

            <p className="text-xs text-white/50 pt-1 flex items-center gap-2">
              <Banknote className="w-4 h-4 text-gold" /> ادفع نقداً عند استلام طلبك
            </p>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="bg-zinc-950 border-y border-gold/20 py-6">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          {[
            { icon: Banknote, label: "الدفع عند الاستلام" },
            { icon: Truck, label: "التوصيل لـ 58 ولاية" },
            { icon: ShieldCheck, label: "منتج عالي الجودة" },
            { icon: MessageCircle, label: "دعم عبر واتساب" },
          ].map((t) => (
            <div key={t.label} className="flex flex-col items-center gap-2">
              <t.icon className="w-6 h-6 text-gold" />
              <span className="text-[11px] md:text-xs text-white/80 font-medium">{t.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* BENEFITS */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 py-14 md:py-20">
        <p className="text-gold text-[11px] tracking-[0.4em] text-center mb-3 font-bold">المزايا</p>
        <h2 className="font-serif text-3xl md:text-4xl text-center mb-12">لماذا هذا العطر مميز</h2>
        {desc && (
          <p className="text-center text-white/70 max-w-2xl mx-auto mb-12 leading-relaxed">
            {desc}
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Sparkles, title: "نوع العطر", desc: "Eau de Parfum فاخر بتركيز عالي." },
            { icon: Clock, title: "ثبات طويل", desc: "يدوم 8 إلى 12 ساعة على البشرة." },
            { icon: Wind, title: "انتشار قوي", desc: "سيلاج واسع يلفت الانتباه دون إفراط." },
            { icon: Award, title: "المناسبات", desc: "مثالي للعمل، السهرات والمناسبات الخاصة." },
            {
              icon: Heart,
              title: "الجمهور",
              desc: `${product.gender === "men" ? "للرجال" : product.gender === "women" ? "للنساء" : "للجنسين"} الباحثين عن الفخامة.`,
            },
            { icon: Crown, title: "تجربة راقية", desc: "تصميم عبوة أنيق وعطر استثنائي." },
          ].map((b) => (
            <div
              key={b.title}
              className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-gold/15 p-6 hover:border-gold/40 transition group"
            >
              <b.icon className="w-7 h-7 text-gold mb-3 group-hover:scale-110 transition" />
              <h3 className="font-serif text-lg mb-2 text-white">{b.title}</h3>
              <p className="text-sm text-white/60 leading-relaxed">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* NOTES */}
      {(product.notes_top?.length || product.notes_heart?.length || product.notes_base?.length) && (
        <section className="bg-gradient-to-b from-zinc-950 to-black border-y border-gold/15 py-14 md:py-20">
          <div className="max-w-5xl mx-auto px-4">
            <p className="text-gold text-[11px] tracking-[0.4em] text-center mb-3 font-bold">
              هرم العطر
            </p>
            <h2 className="font-serif text-3xl md:text-4xl text-center mb-12">نوتات العطر</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  label: "النوتات العليا",
                  notes: product.notes_top,
                  icon: Wind,
                  color: "from-amber-200/20",
                },
                {
                  label: "نوتات القلب",
                  notes: product.notes_heart,
                  icon: Heart,
                  color: "from-rose-300/20",
                },
                {
                  label: "النوتات القاعدية",
                  notes: product.notes_base,
                  icon: Crown,
                  color: "from-gold/30",
                },
              ].map((s) =>
                s.notes?.length ? (
                  <div
                    key={s.label}
                    className={`relative bg-gradient-to-b ${s.color} to-transparent border border-gold/20 p-6 text-center space-y-3`}
                  >
                    <s.icon className="w-8 h-8 text-gold mx-auto" />
                    <h3 className="text-gold font-bold text-xs tracking-[0.3em] uppercase">
                      {s.label}
                    </h3>
                    <p className="text-white/80 text-sm leading-relaxed">{s.notes.join(" · ")}</p>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        </section>
      )}

      {/* WHY LOVED */}
      <section className="bg-zinc-950 border-y border-gold/15 py-14 md:py-20">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-serif text-3xl md:text-4xl text-center mb-12">لماذا يحبّه عملاؤنا</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Crown, t: "عطر فاخر" },
              { icon: Award, t: "أداء استثنائي" },
              { icon: Banknote, t: "قيمة ممتازة" },
              { icon: Sparkles, t: "تقديم أنيق" },
            ].map((x) => (
              <div key={x.t} className="text-center space-y-3 p-4">
                <div className="size-14 mx-auto rounded-full bg-gold/10 border border-gold/30 grid place-items-center">
                  <x.icon className="w-6 h-6 text-gold" />
                </div>
                <p className="text-sm text-white/90 font-medium">{x.t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ORDER CTA */}
      <section className="relative py-14 md:py-20 overflow-hidden bg-gradient-to-br from-black via-zinc-900 to-black">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background: "radial-gradient(circle at 50% 50%, rgba(201,168,76,0.3), transparent 60%)",
          }}
        />
        <div className="relative max-w-3xl mx-auto px-4 text-center space-y-6">
          <h2 className="font-serif text-3xl md:text-5xl text-white">اطلب {name}</h2>
          <button
            onClick={scrollToForm}
            className="bg-gold text-black px-10 py-4 text-sm font-black tracking-widest uppercase hover:bg-yellow-400 transition shadow-2xl shadow-gold/30"
          >
            اطلب الآن بـ {formatDZD(unitPrice, lang)}
          </button>
        </div>
      </section>

      {/* ORDER FORM */}
      <section ref={formRef as any} id="order" className="bg-black py-14 md:py-20">
        <div className="max-w-2xl mx-auto px-4">
          <div className="text-center mb-8">
            <p className="text-gold text-[11px] tracking-[0.4em] font-bold mb-3">أكمل طلبك</p>
            <h2 className="font-serif text-3xl md:text-4xl text-white mb-2">معلومات التوصيل</h2>
            <p className="text-white/60 text-sm">املأ النموذج وسنتصل بك لتأكيد الطلب</p>
          </div>
          <form
            ref={formRef}
            onSubmit={onSubmit}
            onFocusCapture={trackFormInteraction}
            onPointerDownCapture={trackFormInteraction}
            onChangeCapture={trackFormInteraction}
            className="bg-gradient-to-b from-zinc-950 to-black border border-gold/30 shadow-[0_20px_80px_-20px_rgba(201,168,76,0.3)] p-5 md:p-8 space-y-4"
          >
            <Field label="الاسم الكامل *">
              <input
                required
                maxLength={120}
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                placeholder="مثال: محمد أحمد"
                className="w-full bg-black border border-gold/20 px-4 py-3.5 focus:border-gold outline-none text-sm text-white placeholder:text-white/30"
              />
            </Field>

            <Field label="رقم الهاتف *">
              <input
                required
                type="tel"
                inputMode="tel"
                pattern="^0[5-7][0-9]{8}$"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0555 12 34 56"
                className="w-full bg-black border border-gold/20 px-4 py-3.5 focus:border-gold outline-none text-sm text-white placeholder:text-white/30"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="الولاية *">
                <select
                  value={form.wilaya_code}
                  onChange={(e) => setForm({ ...form, wilaya_code: e.target.value })}
                  className="w-full bg-black border border-gold/20 px-2 py-3.5 outline-none text-sm text-white"
                >
                  {WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {w.name_ar}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="البلدية *">
                <input
                  required
                  maxLength={120}
                  value={form.commune}
                  onChange={(e) => setForm({ ...form, commune: e.target.value })}
                  placeholder="البلدية"
                  className="w-full bg-black border border-gold/20 px-4 py-3.5 focus:border-gold outline-none text-sm text-white placeholder:text-white/30"
                />
              </Field>
            </div>

            <Field label="العنوان الكامل">
              <input
                maxLength={300}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="الشارع، الرقم، نقطة مرجعية"
                className="w-full bg-black border border-gold/20 px-4 py-3.5 focus:border-gold outline-none text-sm text-white placeholder:text-white/30"
              />
            </Field>

            <Field label="طريقة التوصيل">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { k: "home", l: "للمنزل" },
                    { k: "desk", l: "نقطة الاستلام" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.k}
                    type="button"
                    onClick={() => setForm({ ...form, shipping_method: m.k as any })}
                    className={`py-3 text-xs font-bold tracking-wider border transition ${
                      form.shipping_method === m.k
                        ? "bg-gold text-black border-gold"
                        : "border-gold/20 text-white hover:border-gold/60"
                    }`}
                  >
                    {m.l}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="الكمية">
              <div className="flex items-center border border-gold/20 w-fit bg-black">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, quantity: Math.max(1, form.quantity - 1) })}
                  className="px-4 py-2.5 text-gold hover:bg-gold hover:text-black transition"
                >
                  −
                </button>
                <span className="px-6 py-2.5 font-bold text-white">{form.quantity}</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, quantity: Math.min(10, form.quantity + 1) })}
                  className="px-4 py-2.5 text-gold hover:bg-gold hover:text-black transition"
                >
                  +
                </button>
              </div>
            </Field>

            {/* Totals */}
            <div className="border-t border-gold/15 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-white/60">
                <span>المنتج</span>
                <span>{formatDZD(subtotal, lang)}</span>
              </div>
              <div className="flex justify-between text-white/60">
                <span>التوصيل</span>
                <span>{formatDZD(shippingCost, lang)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-gold pt-2 border-t border-gold/15">
                <span>المجموع</span>
                <span>{formatDZD(total, lang)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gold text-black py-4 text-sm font-black tracking-widest uppercase hover:bg-yellow-400 transition disabled:opacity-50 shadow-2xl shadow-gold/30"
            >
              {submitting ? "جاري الإرسال…" : "تأكيد الطلب"}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-white/60">
              <Banknote className="w-3.5 h-3.5 text-gold" />
              ادفع نقداً عند الاستلام · بدون أي مقدّم
            </div>
          </form>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-zinc-950 border-t border-gold/15 py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <p className="text-gold text-[11px] tracking-[0.4em] text-center mb-3 font-bold">
            الأسئلة الشائعة
          </p>
          <h2 className="font-serif text-3xl md:text-4xl text-center mb-10">إجابات سريعة</h2>
          <div className="space-y-3">
            {[
              { q: "كم تستغرق مدة التوصيل؟", a: "التوصيل يستغرق من 24 إلى 72 ساعة حسب الولاية." },
              {
                q: "هل الدفع عند الاستلام متاح؟",
                a: "نعم، تدفع نقداً عند استلام طلبك بدون أي مقدّم.",
              },
              {
                q: "هل يمكنني الطلب من أي ولاية؟",
                a: "نعم، نقوم بالتوصيل لجميع الولايات الـ 58 في الجزائر.",
              },
              {
                q: "كيف يمكنني التواصل مع خدمة العملاء؟",
                a: "يمكنك التواصل معنا مباشرة عبر واتساب على الرقم المتوفر.",
              },
            ].map((f) => (
              <details
                key={f.q}
                className="group bg-black border border-gold/15 hover:border-gold/40 transition"
              >
                <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-3">
                  <span className="text-white font-medium text-sm md:text-base">{f.q}</span>
                  <ChevronDown className="w-4 h-4 text-gold shrink-0 transition group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-4 text-white/70 text-sm leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative py-16 md:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-black to-zinc-950" />
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(circle at 30% 50%, rgba(201,168,76,0.35), transparent 60%)",
          }}
        />
        <div className="relative max-w-2xl mx-auto px-4 text-center space-y-6">
          <Crown className="w-10 h-10 text-gold mx-auto" />
          <h2 className="font-serif text-3xl md:text-5xl text-white leading-tight">
            اطلب عطرك الآن
            <br />
            واستمتع بتجربة فاخرة
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              onClick={scrollToForm}
              className="bg-gold text-black px-10 py-4 text-sm font-black tracking-widest uppercase hover:bg-yellow-400 transition shadow-2xl shadow-gold/30"
            >
              اطلب الآن
            </button>
            <a
              href={waLink(waMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white px-8 py-4 text-sm font-bold tracking-wide hover:bg-[#1ebe57] transition"
            >
              <MessageCircle className="w-4 h-4" /> اتصل عبر واتساب
            </a>
          </div>
        </div>
      </section>

      {/* Sticky mobile CTA */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-black/95 backdrop-blur border-t border-gold/30 p-3 flex gap-2">
        <div className="flex-1 flex flex-col justify-center">
          <span className="text-[10px] text-white/50">السعر</span>
          <span className="text-gold font-bold text-lg leading-none">
            {formatDZD(unitPrice, lang)}
          </span>
        </div>
        <a
          href={waLink(waMsg)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="grid place-items-center size-12 bg-[#25D366] text-white"
        >
          <Phone className="w-5 h-5" />
        </a>
        <button
          onClick={scrollToForm}
          className="flex-[2] bg-gold text-black font-black text-sm tracking-widest uppercase px-4"
        >
          اطلب الآن
        </button>
      </div>

      {/* Zoom modal */}
      {zoom && hero && (
        <div
          onClick={() => setZoom(false)}
          className="fixed inset-0 z-50 bg-black/95 grid place-items-center p-4 cursor-zoom-out"
        >
          <button className="absolute top-4 end-4 text-white/80 hover:text-gold" aria-label="إغلاق">
            <X className="w-7 h-7" />
          </button>
          <img src={hero} alt={name} className="max-w-full max-h-full object-contain" />
        </div>
      )}

      {/* spacer for sticky mobile bar */}
      <div className="md:hidden h-20" />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-widest font-bold mb-2 block text-gold uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}
