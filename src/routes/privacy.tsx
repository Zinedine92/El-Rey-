import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Politique de confidentialité — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Politique de confidentialité d'ISAAC PARADISE DE PARFUM : collecte, utilisation et protection de vos données personnelles.",
      },
      { property: "og:title", content: "Politique de confidentialité — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content:
          "Comment ISAAC PARADISE DE PARFUM collecte, utilise et protège vos données personnelles lors de vos commandes.",
      },
      { property: "og:url", content: "https://isaacparfum.online/privacy" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const { lang } = useLang();
  const blocks: Record<string, { title: string; body: string }[]> = {
    ar: [
      {
        title: "البيانات التي نجمعها",
        body: "نجمع المعلومات الضرورية فقط لمعالجة طلبك: الاسم، رقم الهاتف، عنوان التوصيل.",
      },
      {
        title: "كيف نستخدم بياناتك",
        body: "تُستخدم بياناتك حصراً لتأكيد طلبك، التوصيل، والتواصل معك حول طلبك.",
      },
      {
        title: "حماية البيانات",
        body: "نلتزم بحماية بياناتك ولا نشاركها مع أي طرف ثالث باستثناء شركة التوصيل.",
      },
      {
        title: "حقوقك",
        body: "يحق لك الوصول إلى بياناتك أو حذفها بالتواصل معنا عبر " + BRAND.email,
      },
    ],
    fr: [
      {
        title: "Données collectées",
        body: "Nous ne collectons que les informations nécessaires au traitement de votre commande : nom, téléphone, adresse de livraison.",
      },
      {
        title: "Utilisation des données",
        body: "Vos données servent exclusivement à confirmer votre commande, organiser la livraison et vous contacter à propos de votre commande.",
      },
      {
        title: "Protection",
        body: "Nous protégeons vos données et ne les partageons avec aucun tiers, hormis le transporteur.",
      },
      {
        title: "Vos droits",
        body: "Vous pouvez accéder à vos données ou demander leur suppression via " + BRAND.email,
      },
    ],
    en: [
      {
        title: "Data we collect",
        body: "We only collect the information needed to process your order: name, phone number, delivery address.",
      },
      {
        title: "How we use your data",
        body: "Your data is used exclusively to confirm your order, arrange delivery and contact you about your order.",
      },
      {
        title: "Data protection",
        body: "We protect your data and never share it with any third party except the delivery carrier.",
      },
      {
        title: "Your rights",
        body: "You can access or delete your data by contacting us at " + BRAND.email,
      },
    ],
  };
  const list = blocks[lang] ?? blocks.fr;

  return (
    <div className="max-w-3xl mx-auto px-6 py-20 md:py-28">
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-12">{tr("privacy", lang)}</h1>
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
