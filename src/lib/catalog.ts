import type { Lang } from "./i18n";

/** Extensible data catalog taxonomy for the Algerian perfume market. */
export const CONCENTRATIONS = ["EDP", "EDT", "Extrait", "Eau de Cologne", "Huile / Attar"] as const;

export const CATALOG_TAGS = [
  "men",
  "women",
  "unisex",
  "parfum-arabe",
  "designer",
  "niche",
  "budget",
  "best-sellers",
  "nouveautes",
] as const;

export type CatalogTag = (typeof CATALOG_TAGS)[number];

export const TAG_LABEL: Record<string, Record<Lang, string>> = {
  men: { ar: "رجال", fr: "Hommes", en: "Men" },
  women: { ar: "نساء", fr: "Femmes", en: "Women" },
  unisex: { ar: "للجنسين", fr: "Unisexe", en: "Unisex" },
  "parfum-arabe": { ar: "عطر عربي", fr: "Parfum arabe", en: "Arabian perfume" },
  designer: { ar: "ديزاينر", fr: "Designer", en: "Designer" },
  niche: { ar: "نيش", fr: "Niche", en: "Niche" },
  budget: { ar: "أسعار مناسبة", fr: "Budget", en: "Budget" },
  "best-sellers": { ar: "الأكثر مبيعًا", fr: "Best Sellers", en: "Best Sellers" },
  nouveautes: { ar: "جديد", fr: "Nouveautés", en: "New arrivals" },
};

export function tagLabel(tag: string, lang: Lang) {
  return TAG_LABEL[tag]?.[lang] ?? tag;
}

/** Tags surfaced as quick filters in the shop (gender has its own chips). */
export const FILTER_TAGS: string[] = [
  "parfum-arabe",
  "designer",
  "niche",
  "budget",
  "best-sellers",
  "nouveautes",
];
