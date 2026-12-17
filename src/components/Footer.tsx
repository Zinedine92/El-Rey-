import { STORE } from "@/config/store";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Mail, Phone, MapPin, MessageCircle, Music2 } from "lucide-react";
import { BRAND, waLink } from "@/lib/brand";
import logoUrl from "@/assets/logo.webp";

export function Footer() {
  const { lang } = useLang();
  const year = new Date().getFullYear();

  return (
    <footer className="lux-dark text-ivory/75 pt-16 pb-8 px-6 md:px-8 mt-24 border-t border-gold/15">
      <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12 text-sm">
        <div className="md:col-span-2">
          <img
            src={logoUrl}
            alt={STORE.name}
            className="h-16 md:h-20 w-auto mb-3"
            width={980}
            height={912}
            loading="lazy"
          />
          <p className="font-serif text-xl text-ivory mb-2 tracking-[0.18em]">{BRAND.name}</p>
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-soft mb-4">
            {tr("tagline", lang)}
          </p>
          <p className="text-ivory/75 max-w-md leading-relaxed mb-6">{tr("about_body", lang)}</p>
          <div className="flex gap-3">
            <a
              href={BRAND.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="size-10 grid place-items-center border border-gold/20 hover:border-gold hover:text-gold transition"
            >
              <Instagram className="size-4" />
            </a>
            <a
              href={BRAND.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="size-10 grid place-items-center border border-gold/20 hover:border-gold hover:text-gold transition"
            >
              <Facebook className="size-4" />
            </a>
            <a
              href={waLink()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="size-10 grid place-items-center border border-gold/20 hover:border-gold hover:text-gold transition"
            >
              <MessageCircle className="size-4" />
            </a>
            <a
              href={BRAND.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="size-10 grid place-items-center border border-gold/20 hover:border-gold hover:text-gold transition"
            >
              <Music2 className="size-4" />
            </a>
          </div>
        </div>

        <div className="space-y-2.5">
          <p className="text-[10px] uppercase tracking-widest text-gold-soft mb-3">Navigation</p>
          <Link to="/" className="block hover:text-gold transition">
            {tr("nav_home", lang)}
          </Link>
          <Link to="/shop" className="block hover:text-gold transition">
            {tr("nav_shop", lang)}
          </Link>
          <Link to="/about" className="block hover:text-gold transition">
            {tr("nav_about", lang)}
          </Link>
          <Link to="/faq" className="block hover:text-gold transition">
            {tr("nav_faq", lang)}
          </Link>
          <Link to="/contact" className="block hover:text-gold transition">
            {tr("nav_contact", lang)}
          </Link>
          <Link to="/connect" className="block hover:text-gold transition">
            Assistant IA · AI Assistant
          </Link>
        </div>

        <div className="space-y-2.5">
          <p className="text-[10px] uppercase tracking-widest text-gold-soft mb-3">
            {tr("policies", lang)}
          </p>
          <Link to="/shipping" className="block hover:text-gold transition">
            {tr("shipping_title", lang)}
          </Link>
          <Link to="/returns" className="block hover:text-gold transition">
            {tr("returns_title", lang)}
          </Link>
          <Link to="/privacy" className="block hover:text-gold transition">
            {tr("privacy", lang)}
          </Link>
          <Link to="/terms" className="block hover:text-gold transition">
            {tr("terms", lang)}
          </Link>
          <p className="pt-3 flex items-start gap-2">
            <MapPin className="size-3.5 mt-0.5 text-gold shrink-0" />
            {BRAND.address}
          </p>
          <p className="flex items-start gap-2">
            <Phone className="size-3.5 mt-0.5 text-gold shrink-0" />
            {BRAND.phone}
          </p>
          <p className="flex items-start gap-2">
            <Mail className="size-3.5 mt-0.5 text-gold shrink-0" />
            {BRAND.email}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-gold/15 text-center text-[11px] text-ivory/75">
        © {year} {BRAND.name} — {tr("rights", lang)}.
      </div>
    </footer>
  );
}
