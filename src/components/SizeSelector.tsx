import { Check } from "lucide-react";
import { formatDZD, useLang } from "@/lib/store";
import { type ProductVariant, variantLabel, isVariantAvailable } from "@/lib/variants";

type Props = {
  variants: ProductVariant[];
  selectedId: string | null;
  onSelect: (v: ProductVariant) => void;
  title?: string;
};

/** Elegant gold/black size chooser — not a plain dropdown. */
export function SizeSelector({ variants, selectedId, onSelect, title }: Props) {
  const { lang } = useLang();
  if (variants.length === 0) return null;

  const heading =
    title ??
    (lang === "ar" ? "اختر الحجم" : lang === "fr" ? "Choisissez la taille" : "Choose size");

  return (
    <div className="mb-5">
      <p className="text-[11px] uppercase tracking-[0.25em] text-ivory/70 mb-3">{heading}</p>
      <div
        role="radiogroup"
        aria-label={heading}
        className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
      >
        {variants.map((v) => {
          const available = isVariantAvailable(v);
          const selected = v.id === selectedId;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!available}
              onClick={() => onSelect(v)}
              className={[
                "relative text-start px-3 py-3 border transition min-h-[62px]",
                selected
                  ? "border-gold bg-gold/10 ring-1 ring-gold/60"
                  : "border-gold/25 bg-ivory/[0.03] hover:border-gold/60",
                !available ? "opacity-40 cursor-not-allowed line-through" : "",
              ].join(" ")}
            >
              <span className="block text-sm font-bold text-ivory">{variantLabel(v, lang)}</span>
              <span className={`block text-xs mt-0.5 ${selected ? "text-gold" : "text-ivory/60"}`}>
                {formatDZD(Number(v.price), lang)}
              </span>
              {selected && (
                <Check className="size-3.5 text-gold absolute top-2 end-2" aria-hidden="true" />
              )}
              {!available && (
                <span className="absolute bottom-1 end-2 text-[9px] uppercase tracking-wider text-red-400 no-underline">
                  {lang === "ar" ? "نفد" : lang === "fr" ? "épuisé" : "sold out"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
