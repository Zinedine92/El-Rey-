import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, MapPin, MessageCircle, Instagram, Facebook } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { BRAND, waLink } from "@/lib/brand";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Contactez ISAAC PARADISE DE PARFUM à Alger. WhatsApp, téléphone, email pour toute question sur nos parfums.",
      },
      { property: "og:title", content: "Contact — ISAAC PARADISE DE PARFUM" },
      { property: "og:description", content: "Nous joindre pour toute question sur nos parfums." },
      { property: "og:url", content: "https://isaacparfum.online/contact" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { lang } = useLang();
  const items = [
    { icon: MapPin, label: BRAND.address, href: undefined },
    { icon: Phone, label: BRAND.phone, href: `tel:${BRAND.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: BRAND.email, href: `mailto:${BRAND.email}` },
    { icon: MessageCircle, label: "WhatsApp", href: waLink() },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-20 md:py-28 text-center">
      <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3">
        ISAAC PARADISE DE PARFUM
      </p>
      <h1 className="font-serif text-4xl md:text-5xl mb-12">{tr("contact_title", lang)}</h1>

      <h2 className="font-serif text-2xl md:text-3xl mb-6">
        {lang === "ar" ? "معلومات التواصل" : lang === "fr" ? "Nos coordonnées" : "Contact details"}
      </h2>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map(({ icon: Icon, label, href }, i) => {
          const inner = (
            <>
              <Icon className="size-6 mx-auto mb-4 text-gold" />
              <p className="text-sm break-words">{label}</p>
            </>
          );
          return href ? (
            <a
              key={i}
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="bg-charcoal p-8 border border-gold/5 hover:border-gold transition"
            >
              {inner}
            </a>
          ) : (
            <div key={i} className="bg-charcoal p-8 border border-gold/5">
              {inner}
            </div>
          );
        })}
      </div>

      <h2 className="mt-14 font-serif text-2xl md:text-3xl mb-6">
        {lang === "ar" ? "تابعنا" : lang === "fr" ? "Nous suivre" : "Follow us"}
      </h2>

      <div className="flex justify-center gap-3">
        <a
          href={BRAND.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="size-11 grid place-items-center border border-gold/15 hover:border-gold hover:text-gold transition"
        >
          <Instagram className="size-4" />
        </a>
        <a
          href={BRAND.facebook}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Facebook"
          className="size-11 grid place-items-center border border-gold/15 hover:border-gold hover:text-gold transition"
        >
          <Facebook className="size-4" />
        </a>
      </div>
    </div>
  );
}
