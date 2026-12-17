import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import * as React from "react";
import { Plus, Minus } from "lucide-react";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Questions fréquentes sur les parfums ISAAC PARADISE DE PARFUM : authenticité, paiement à la livraison, délais de livraison en Algérie.",
      },
      { property: "og:title", content: "FAQ — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content: "Réponses aux questions fréquentes sur nos parfums et notre service de livraison.",
      },
      { property: "og:url", content: "https://isaacparfum.online/faq" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/faq" }],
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
              name: "هل العطور أصلية؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "نعم، جميع عطورنا أصلية 100% بمكونات فاخرة وثبات طويل.",
              },
            },
            {
              "@type": "Question",
              name: "كيف يتم الدفع؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "الدفع نقداً عند استلام الطلب من شركة التوصيل.",
              },
            },
            {
              "@type": "Question",
              name: "كم تستغرق مدة التوصيل؟",
              acceptedAnswer: { "@type": "Answer", text: "بين 24 و 72 ساعة حسب الولاية." },
            },
            {
              "@type": "Question",
              name: "هل يمكنني إرجاع المنتج؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "يمكنك فحص الطلب قبل الدفع. في حال وجود عيب نستبدله مجاناً.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: FaqPage,
});

function FaqPage() {
  const { lang } = useLang();
  const items: Array<{ q: any; a: any }> = [
    { q: "faq_q1", a: "faq_a1" },
    { q: "faq_q2", a: "faq_a2" },
    { q: "faq_q3", a: "faq_a3" },
    { q: "faq_q4", a: "faq_a4" },
  ];
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-6 py-20 md:py-28">
      <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3 text-center">
        ISAAC PARADISE DE PARFUM
      </p>
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-12">{tr("faq_title", lang)}</h1>
      <div className="divide-y divide-gold/10 border-y border-gold/10">
        {items.map((it, i) => {
          const isOpen = open === i;
          return (
            <div key={i}>
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                className="w-full flex items-center justify-between text-start py-5 hover:text-gold transition"
              >
                <span className="font-serif text-lg md:text-xl">{tr(it.q, lang)}</span>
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
    </div>
  );
}
