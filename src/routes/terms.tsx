import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Conditions générales — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Conditions générales de vente d'ISAAC PARADISE DE PARFUM : commande, paiement à la livraison, livraison et retours.",
      },
      { property: "og:title", content: "Conditions générales — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content:
          "Conditions générales de vente d'ISAAC PARADISE DE PARFUM : commande, paiement à la livraison, livraison et retours.",
      },
      { property: "og:url", content: "https://isaacparfum.online/terms" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  const { lang } = useLang();
  const blocks: Record<string, { title: string; body: string }[]> = {
    ar: [
      { title: "الطلبات", body: "تُعتبر جميع الطلبات نهائية بعد تأكيدها هاتفياً من قبل فريقنا." },
      { title: "الدفع", body: "الدفع يتم نقداً عند استلام الطلب. لا توجد رسوم خفية." },
      { title: "التوصيل", body: "نوصل إلى جميع ولايات الجزائر الـ58 خلال 24 إلى 72 ساعة حسب الولاية." },
      { title: "الإرجاع", body: "في حال وصول منتج معيب نقوم باستبداله مجاناً خلال 48 ساعة." },
    ],
    fr: [
      {
        title: "Commandes",
        body: "Toutes les commandes sont définitives après confirmation téléphonique par notre équipe.",
      },
      { title: "Paiement", body: "Paiement en espèces à la livraison. Aucun frais caché." },
      {
        title: "Livraison",
        body: "Nous livrons dans les 58 wilayas d'Algérie sous 24 à 72 heures selon la wilaya.",
      },
      { title: "Retours", body: "En cas de produit défectueux, échange gratuit sous 48 heures." },
    ],
    en: [
      { title: "Orders", body: "All orders are final once confirmed by phone by our team." },
      { title: "Payment", body: "Cash on delivery. No hidden fees." },
      {
        title: "Delivery",
        body: "We deliver to all 58 Algerian wilayas within 24 to 72 hours depending on the wilaya.",
      },
      { title: "Returns", body: "Defective items are exchanged free of charge within 48 hours." },
    ],
  };
  const list = blocks[lang] ?? blocks.fr;
  return (
    <div className="max-w-3xl mx-auto px-6 py-20 md:py-28">
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-12">{tr("terms", lang)}</h1>
      <div className="space-y-8">
        {list.map((b, i) => (
          <section key={i}>
            <h2 className="font-serif text-2xl mb-3 text-gold">{b.title}</h2>
            <p className="text-ivory/70 leading-relaxed">{b.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
