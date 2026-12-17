import { MessageCircle } from "lucide-react";
import { useRouterState } from "@tanstack/react-router";
import { BRAND, waLink } from "@/lib/brand";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

export function WhatsAppFloat() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang } = useLang();

  // Pages that render a fixed bottom order bar on mobile.
  const hasStickyBar = pathname.startsWith("/products/") || pathname.startsWith("/offer/");
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) return null;

  return (
    <a
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${BRAND.name} — ${tr("wa_float_cta", lang)}`}
      className={`fixed ${hasStickyBar ? "bottom-24" : "bottom-5"} md:bottom-6 end-4 md:end-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-xl shadow-black/25 ps-3 pe-4 py-3 md:py-3.5 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold transition-transform`}
    >
      <span
        className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-20"
        aria-hidden="true"
      />
      <MessageCircle className="relative size-6 shrink-0" strokeWidth={2.2} />
      <span className="relative text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
        {tr("wa_float_cta", lang)}
      </span>
    </a>
  );
}
