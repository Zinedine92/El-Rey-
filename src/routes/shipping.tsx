import { createFileRoute } from "@tanstack/react-router";
import { Truck, MapPinned, Clock, CreditCard } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { title: "Politique de livraison — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Livraison ISAAC PARADISE DE PARFUM : 58 wilayas, paiement à la livraison, délais 24 à 72 heures selon la wilaya.",
      },
      { property: "og:title", content: "Politique de livraison — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content: "Livraison nationale en Algérie, paiement à la livraison.",
      },
      { property: "og:url", content: "https://isaacparfum.online/shipping" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/shipping" }],
  }),
  component: ShippingPage,
});

function ShippingPage() {
  const { lang } = useLang();
  const cards = [
    { icon: MapPinned, t: tr("nationwide_title", lang), d: tr("nationwide_desc", lang) },
    { icon: Clock, t: tr("eta_title", lang), d: tr("eta_desc", lang) },
    { icon: CreditCard, t: tr("cod_title", lang), d: tr("cod_desc", lang) },
    { icon: Truck, t: tr("trust_ship", lang), d: tr("free_shipping_hint", lang) },
  ];
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 md:py-28">
      <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3 text-center">
        ISAAC PARADISE DE PARFUM
      </p>
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-6">
        {tr("shipping_title", lang)}
      </h1>
      <p className="text-center text-ivory/70 leading-relaxed max-w-2xl mx-auto mb-14">
        {tr("shipping_intro", lang)}
      </p>
      <div className="grid sm:grid-cols-2 gap-5">
        {cards.map(({ icon: Icon, t, d }, i) => (
          <div key={i} className="bg-charcoal border border-gold/5 p-6">
            <Icon className="size-6 text-gold mb-4" />
            <h3 className="font-serif text-lg mb-2">{t}</h3>
            <p className="text-sm text-ivory/60 leading-relaxed">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
