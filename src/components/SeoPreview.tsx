import { STORE } from "@/config/store";
import { useMemo } from "react";

type Product = {
  slug: string;
  name_ar?: string | null;
  name_fr?: string | null;
  name_en?: string | null;
  description_ar?: string | null;
  description_fr?: string | null;
  description_en?: string | null;
  brand?: string | null;
  price?: number | null;
  images?: string[] | null;
};

const BASE_URL = STORE.url;

export function buildOfferSeo(p: Product) {
  const name = p.name_ar || p.name_fr || p.name_en || "عرض حصري";
  const baseDesc =
    p.description_ar ||
    p.description_fr ||
    p.description_en ||
    "عطر فاخر بسعر استثنائي. الدفع عند الاستلام، توصيل لجميع 69 ولاية.";
  const desc = `🔥 ${baseDesc}`.slice(0, 160);
  const url = `${BASE_URL}/offer/${p.slug}`;
  const title = `🔥 ${name} — عرض حصري | ${STORE.name}`;
  const image = p.images?.[0];
  return { name, title, desc, url, image };
}

export function SeoPreview({ product }: { product: Product }) {
  const seo = useMemo(() => buildOfferSeo(product), [product]);
  const titleLen = seo.title.length;
  const descLen = seo.desc.length;
  const titleWarn = titleLen > 60;
  const descWarn = descLen > 160 || descLen < 80;

  return (
    <div className="grid md:grid-cols-2 gap-4 p-4 bg-sand/40 border-t border-obsidian/10">
      {/* Google preview */}
      <div>
        <div className="text-[10px] uppercase tracking-widest text-obsidian/50 mb-2">
          Google Search
        </div>
        <div className="bg-white p-4 border border-obsidian/10 rounded">
          <div className="text-xs text-obsidian/70 truncate">
            {STORE.domain} › offer › {product.slug}
          </div>
          <div className="text-[#1a0dab] text-lg leading-snug mt-1 truncate">{seo.title}</div>
          <div className="text-sm text-obsidian/70 mt-1 line-clamp-2" dir="auto">
            {seo.desc}
          </div>
        </div>
        <div className="flex gap-4 mt-2 text-[10px] uppercase tracking-widest">
          <span className={titleWarn ? "text-red-600" : "text-emerald-700"}>
            Title {titleLen}/60
          </span>
          <span className={descWarn ? "text-amber-600" : "text-emerald-700"}>
            Desc {descLen}/160
          </span>
        </div>
      </div>

      {/* Facebook / WhatsApp OG preview */}
      <div>
        <div className="text-[10px] uppercase tracking-widest text-obsidian/50 mb-2">
          Facebook · WhatsApp · Instagram
        </div>
        <div className="bg-white border border-obsidian/10 rounded overflow-hidden">
          {seo.image ? (
            <img
              src={seo.image}
              alt={seo.name}
              className="w-full aspect-[1.91/1] object-cover bg-stone-100"
            />
          ) : (
            <div className="w-full aspect-[1.91/1] bg-stone-100 grid place-items-center text-xs text-obsidian/40">
              (no image — add product image)
            </div>
          )}
          <div className="p-3">
            <div className="text-[10px] uppercase text-obsidian/50">{STORE.domain}</div>
            <div className="font-medium text-sm mt-1 line-clamp-2" dir="auto">
              {seo.title}
            </div>
            <div className="text-xs text-obsidian/60 mt-1 line-clamp-2" dir="auto">
              {seo.desc}
            </div>
          </div>
        </div>
        <div className="mt-2 text-[10px] uppercase tracking-widest text-obsidian/50">
          og:url · <span className="normal-case tracking-normal">{seo.url}</span>
        </div>
      </div>
    </div>
  );
}
