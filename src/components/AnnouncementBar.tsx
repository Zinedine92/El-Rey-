import { CreditCard, Truck, Clock } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

/**
 * Slim campaign bar above the header. Only states facts already true for the
 * store: COD, 58-wilaya delivery, 24-72h shipping window.
 */
export function AnnouncementBar() {
  const { lang } = useLang();
  const items = [
    { Icon: Truck, label: tr("trust_ship", lang) },
    { Icon: CreditCard, label: tr("trust_cod", lang) },
    { Icon: Clock, label: tr("ann_fast", lang) },
  ];

  return (
    <div className="bg-gold text-obsidian overflow-hidden">
      {/* Desktop: static row */}
      <div className="hidden md:flex max-w-7xl mx-auto px-6 py-1.5 items-center justify-center gap-8">
        {items.map(({ Icon, label }) => (
          <span
            key={label}
            className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]"
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {label}
          </span>
        ))}
      </div>
      {/* Mobile: marquee so nothing is truncated */}
      <div className="md:hidden py-1.5">
        <div className="flex w-max animate-marquee gap-6 pe-6">
          {[...items, ...items].map(({ Icon, label }, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] whitespace-nowrap"
            >
              <Icon className="size-3 shrink-0" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
