import * as React from "react";
import { optimizedImage, optimizedSrcSet } from "@/lib/image";
import { X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";

type Props = {
  images: string[];
  alt: string;
};

/**
 * Luxury product gallery: main image + thumbnail strip, with a click-to-zoom
 * lightbox (keyboard + arrow navigation). Falls back to a single image when
 * only one is available, and to a monogram tile when there are none.
 */
export function ProductGallery({ images, alt }: Props) {
  const list = (images ?? []).filter(Boolean);
  const [index, setIndex] = React.useState(0);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (index > list.length - 1) setIndex(0);
  }, [list.length]);

  const go = React.useCallback(
    (dir: number) => {
      if (list.length < 2) return;
      setIndex((i) => (i + dir + list.length) % list.length);
    },
    [list.length],
  );

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go]);

  if (list.length === 0) {
    return (
      <div className="aspect-square md:aspect-[4/5] bg-obsidian/40 border border-gold/15 overflow-hidden">
        <div className="w-full h-full grid place-items-center bg-obsidian/60">
          <span className="font-serif text-6xl text-ivory/25">{alt.slice(0, 2)}</span>
        </div>
      </div>
    );
  }

  const current = list[index];

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={alt}
        className="group relative aspect-square md:aspect-[4/5] bg-obsidian/40 border border-gold/15 overflow-hidden cursor-zoom-in"
      >
        <img
          src={optimizedImage(current, 900)}
          srcSet={optimizedSrcSet(current, [600, 900, 1200])}
          sizes="(min-width: 768px) 50vw, 100vw"
          width={900}
          height={1125}
          alt={list.length > 1 ? `${alt} — image ${index + 1}` : alt}
          title={alt}
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
        <span className="absolute bottom-3 end-3 grid place-items-center size-10 border border-gold/40 bg-obsidian/70 text-gold backdrop-blur-sm opacity-90">
          <ZoomIn className="size-4" aria-hidden="true" />
        </span>
      </button>

      {list.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${alt} — ${i + 1}`}
              aria-current={i === index}
              className={`aspect-square overflow-hidden border transition ${
                i === index
                  ? "border-gold"
                  : "border-gold/15 opacity-70 hover:opacity-100 hover:border-gold/50"
              }`}
            >
              <img
                src={optimizedImage(src, 200)}
                width={200}
                height={200}
                alt={`${alt} — vue ${i + 1}`}
                title={`${alt} — ${i + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute top-4 end-4 grid place-items-center size-11 border border-gold/40 text-gold hover:bg-gold/10 transition"
          >
            <X className="size-5" aria-hidden="true" />
          </button>

          {list.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                aria-label="Previous"
                className="absolute start-3 md:start-8 grid place-items-center size-11 border border-gold/40 text-gold hover:bg-gold/10 transition"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                aria-label="Next"
                className="absolute end-3 md:end-8 grid place-items-center size-11 border border-gold/40 text-gold hover:bg-gold/10 transition"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          )}

          <img
            src={optimizedImage(current, 1600, 85)}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86vh] max-w-[92vw] object-contain shadow-2xl"
          />

          {list.length > 1 && (
            <p className="absolute bottom-5 text-[11px] uppercase tracking-[0.3em] text-ivory/60">
              {index + 1} / {list.length}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
