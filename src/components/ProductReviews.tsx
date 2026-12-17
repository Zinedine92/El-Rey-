import { Star } from "lucide-react";
import { useLang } from "@/lib/store";
import { useProductReviews, averageRating } from "@/lib/reviews";

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={i <= Math.round(value) ? "fill-gold text-gold" : "text-ivory/25"}
        />
      ))}
    </span>
  );
}

const T = {
  title: { ar: "آراء العملاء", fr: "Avis clients", en: "Customer reviews" },
  none: {
    ar: "لا توجد مراجعات بعد لهذا العطر.",
    fr: "Aucun avis pour ce parfum pour le moment.",
    en: "No reviews yet for this fragrance.",
  },
  count: {
    ar: (n: number) => `${n} مراجعة`,
    fr: (n: number) => `${n} avis`,
    en: (n: number) => `${n} review${n > 1 ? "s" : ""}`,
  },
} as const;

export function ProductReviews({ productId }: { productId: string }) {
  const { lang } = useLang();
  const { data: reviews } = useProductReviews(productId);
  const list = reviews ?? [];
  const avg = averageRating(list);

  return (
    <section className="max-w-3xl mx-auto px-5 sm:px-6 md:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="font-serif text-2xl md:text-3xl">{T.title[lang]}</h2>
        {avg !== null && (
          <div className="flex items-center gap-2">
            <Stars value={avg} />
            <span className="text-sm text-ivory/75">
              {avg.toFixed(1)} · {T.count[lang](list.length)}
            </span>
          </div>
        )}
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-ivory/60">{T.none[lang]}</p>
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <li key={r.id} className="border border-gold/15 bg-ivory/[0.04] p-4">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="text-sm font-medium text-ivory">{r.author_name}</p>
                <Stars value={r.rating} size={14} />
              </div>
              {r.body && <p className="text-sm text-ivory/80 leading-relaxed">{r.body}</p>}
              <p className="mt-2 text-[10px] uppercase tracking-widest text-ivory/40">
                {new Date(r.review_date).toLocaleDateString(
                  lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB",
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
