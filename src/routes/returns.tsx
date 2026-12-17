import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, MessageCircle, PackageCheck } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { BRAND, waLink } from "@/lib/brand";

export const Route = createFileRoute("/returns")({
  head: () => ({
    meta: [
      { title: "Politique de retour — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Politique de retour et d'échange ISAAC PARADISE DE PARFUM. Inspection avant paiement, échange gratuit en cas de défaut.",
      },
      { property: "og:title", content: "Politique de retour — ISAAC PARADISE DE PARFUM" },
      { property: "og:description", content: "Retours et échanges en toute confiance." },
      { property: "og:url", content: "https://isaacparfum.online/returns" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/returns" }],
  }),
  component: ReturnsPage,
});

function ReturnsPage() {
  const { lang } = useLang();
  return (
    <div className="max-w-4xl mx-auto px-6 py-20 md:py-28">
      <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3 text-center">
        ISAAC PARADISE DE PARFUM
      </p>
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-6">
        {tr("returns_title", lang)}
      </h1>
      <p className="text-center text-ivory/70 leading-relaxed max-w-2xl mx-auto mb-14">
        {tr("returns_intro", lang)}
      </p>

      <div className="grid sm:grid-cols-3 gap-5 mb-12">
        {[
          { icon: PackageCheck, t: tr("trust_cod", lang), d: tr("cod_desc", lang) },
          { icon: ShieldCheck, t: tr("trust_auth", lang), d: tr("faq_a1", lang) },
          { icon: MessageCircle, t: tr("trust_support", lang), d: tr("wa_desc", lang) },
        ].map(({ icon: Icon, t, d }, i) => (
          <div key={i} className="bg-charcoal border border-gold/5 p-6 text-center">
            <Icon className="size-6 text-gold mx-auto mb-4" />
            <h3 className="font-serif text-lg mb-2">{t}</h3>
            <p className="text-sm text-ivory/60 leading-relaxed">{d}</p>
          </div>
        ))}
      </div>

      <div className="text-center">
        <a
          href={waLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-gold text-obsidian px-8 py-4 text-xs uppercase tracking-widest hover:bg-gold hover:text-obsidian transition"
        >
          {tr("wa_cta", lang)} — {BRAND.name}
        </a>
      </div>
    </div>
  );
}
