import type { Product } from "./products";
import type { Lang } from "./i18n";

/**
 * Derives soft descriptors ONLY from data already stored on the product
 * (notes + category + gender + size). Nothing is invented: when the product
 * has no notes/category, every derived list comes back empty and the UI hides
 * the related section.
 */

export type Family = "fresh" | "sweet" | "woody" | "floral";

const FAMILY_KEYWORDS: Record<Family, string[]> = {
  fresh: [
    "citrus",
    "agrume",
    "حمضي",
    "bergamot",
    "برغموت",
    "lemon",
    "ليمون",
    "marine",
    "aquatic",
    "بحري",
    "منعش",
    "fresh",
    "mint",
    "نعناع",
    "lavande",
    "لافندر",
    "green",
    "pamplemousse",
    "orange",
    "بحرية",
  ],
  sweet: [
    "vanille",
    "vanilla",
    "فانيليا",
    "caramel",
    "كراميل",
    "sugar",
    "سكر",
    "gourmand",
    "حلو",
    "miel",
    "honey",
    "عسل",
    "tonka",
    "praline",
    "chocolat",
    "شوكولا",
  ],
  woody: [
    "oud",
    "عود",
    "bois",
    "wood",
    "خشب",
    "santal",
    "صندل",
    "cedre",
    "cedar",
    "أرز",
    "musc",
    "musk",
    "مسك",
    "amber",
    "عنبر",
    "ambre",
    "cuir",
    "leather",
    "جلد",
    "tabac",
    "patchouli",
    "باتشولي",
  ],
  floral: [
    "rose",
    "ورد",
    "jasmin",
    "ياسمين",
    "fleur",
    "floral",
    "زهر",
    "زهري",
    "iris",
    "peony",
    "pivoine",
    "tubereuse",
    "lys",
  ],
};

export const FAMILY_LABEL: Record<Family, Record<Lang, string>> = {
  fresh: { ar: "منعش وحمضي", fr: "Frais et hespéridé", en: "Fresh & citrusy" },
  sweet: { ar: "حلو ودافئ", fr: "Sucré et chaleureux", en: "Sweet & warm" },
  woody: { ar: "خشبي وقوي", fr: "Boisé et intense", en: "Woody & bold" },
  floral: { ar: "زهري وأنيق", fr: "Floral et élégant", en: "Floral & elegant" },
};

const OCCASION_LABEL: Record<Family, Record<Lang, string>> = {
  fresh: { ar: "النهار والخدمة", fr: "Journée & travail", en: "Daytime & work" },
  floral: { ar: "المناسبات واللقاءات", fr: "Sorties & rencontres", en: "Outings & meetings" },
  sweet: { ar: "السهرات", fr: "Soirées", en: "Evenings" },
  woody: { ar: "السهرات والمناسبات", fr: "Soirées & occasions", en: "Evenings & occasions" },
};

const SEASON_LABEL: Record<Family, Record<Lang, string>> = {
  fresh: { ar: "الربيع والصيف", fr: "Printemps / Été", en: "Spring / Summer" },
  floral: { ar: "الربيع", fr: "Printemps", en: "Spring" },
  sweet: { ar: "الخريف والشتاء", fr: "Automne / Hiver", en: "Autumn / Winter" },
  woody: { ar: "الخريف والشتاء", fr: "Automne / Hiver", en: "Autumn / Winter" },
};

export const AUDIENCE_LABEL: Record<Product["gender"], Record<Lang, string>> = {
  men: { ar: "الرجال", fr: "Homme", en: "Men" },
  women: { ar: "النساء", fr: "Femme", en: "Women" },
  unisex: { ar: "الرجال والنساء", fr: "Homme & Femme", en: "Men & Women" },
};

export function productFamilies(p: Product): Family[] {
  const hay = [
    p.category,
    ...(p.notes_top ?? []),
    ...(p.notes_heart ?? []),
    ...(p.notes_base ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (!hay.trim()) return [];
  return (Object.keys(FAMILY_KEYWORDS) as Family[]).filter((f) =>
    FAMILY_KEYWORDS[f].some((k) => hay.includes(k)),
  );
}

/** Bullet list for the "this fragrance suits you if…" block. */
export function suitabilityPoints(p: Product, lang: Lang): string[] {
  const out: string[] = [];
  const fams = productFamilies(p);

  const audience = AUDIENCE_LABEL[p.gender][lang];
  out.push(
    lang === "ar"
      ? `تدوّر على عطر موجّه لـ${audience}`
      : lang === "fr"
        ? `Vous cherchez un parfum ${audience.toLowerCase()}`
        : `You want a fragrance made for ${audience.toLowerCase()}`,
  );

  fams.forEach((f) => {
    const label = FAMILY_LABEL[f][lang].toLowerCase();
    out.push(
      lang === "ar"
        ? `تحب الطابع ${FAMILY_LABEL[f].ar}`
        : lang === "fr"
          ? `Vous aimez les sillages ${label}`
          : `You enjoy ${label} signatures`,
    );
  });

  if (p.size_ml) {
    out.push(
      lang === "ar"
        ? `تفضّل حجم ${p.size_ml} مل`
        : lang === "fr"
          ? `Vous préférez le format ${p.size_ml} ml`
          : `You prefer the ${p.size_ml} ml format`,
    );
  }

  return out.slice(0, 4);
}

/** Fact rows for "what to expect" — only rows backed by stored data. */
export function expectationRows(
  p: Product,
  lang: Lang,
): Array<{ key: string; label: string; value: string }> {
  const rows: Array<{ key: string; label: string; value: string }> = [];
  const fams = productFamilies(p);

  rows.push({
    key: "audience",
    label: "expect_audience",
    value: AUDIENCE_LABEL[p.gender][lang],
  });

  if (fams.length > 0) {
    rows.push({
      key: "character",
      label: "expect_character",
      value: fams.map((f) => FAMILY_LABEL[f][lang]).join(" · "),
    });
    rows.push({
      key: "occasion",
      label: "expect_occasion",
      value: [...new Set(fams.map((f) => OCCASION_LABEL[f][lang]))].join(" · "),
    });
    rows.push({
      key: "season",
      label: "expect_season",
      value: [...new Set(fams.map((f) => SEASON_LABEL[f][lang]))].join(" · "),
    });
  }

  if (p.category) rows.push({ key: "type", label: "filter_type", value: p.category });
  if (p.size_ml) rows.push({ key: "size", label: "expect_size", value: `${p.size_ml} ml` });

  return rows;
}
