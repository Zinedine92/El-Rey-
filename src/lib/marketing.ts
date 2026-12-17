/**
 * Structured marketing data layer for products (admin-only).
 *
 * Purpose: power Meta/TikTok ad generation and product-page copy later on.
 * Rule: nothing here is inferred about a fragrance. Any field the admin does
 * not fill stays empty and `data_confidence` says how trustworthy the row is.
 */

export type AdAngle = {
  title: string;
  angle: string;
  hook?: string;
  audience?: string;
  channel?: string; // meta | tiktok | both
};

export type ProductMarketing = {
  id?: string;
  product_id: string;
  audience_age_min: number | null;
  audience_age_max: number | null;
  audience_gender: string | null;
  audience_type: string[];
  customer_problem: string | null;
  purchase_motivation: string[];
  key_benefits: string[];
  desired_result: string | null;
  objections: string[];
  trust_points: string[];
  ad_angles: AdAngle[];
  hooks: string[];
  keywords: string[];
  marketing_tags: string[];
  occasions: string[];
  season: string[];
  scent_family: string[];
  longevity: string | null;
  projection: string | null;
  price_positioning: string | null;
  competitors: string[];
  data_confidence: "unverified" | "partial" | "verified";
  notes: string | null;
};

export function emptyMarketing(product_id: string): ProductMarketing {
  return {
    product_id,
    audience_age_min: null,
    audience_age_max: null,
    audience_gender: null,
    audience_type: [],
    customer_problem: null,
    purchase_motivation: [],
    key_benefits: [],
    desired_result: null,
    objections: [],
    trust_points: [],
    ad_angles: [],
    hooks: [],
    keywords: [],
    marketing_tags: [],
    occasions: [],
    season: [],
    scent_family: [],
    longevity: null,
    projection: null,
    price_positioning: null,
    competitors: [],
    data_confidence: "unverified",
    notes: null,
  };
}

/* ---------------------------- Managed taxonomy ---------------------------- */

export const AUDIENCE_GENDERS = ["homme", "femme", "mixte"] as const;

export const AUDIENCE_TYPES = [
  "étudiant",
  "jeune actif",
  "professionnel",
  "marié(e)",
  "cadeau / offrant",
  "collectionneur",
  "premier achat parfum",
  "revendeur",
] as const;

export const MOTIVATIONS = [
  "sentir bon toute la journée",
  "se démarquer",
  "confiance en soi",
  "attirer les compliments",
  "cadeau",
  "alternative abordable",
  "occasion spéciale",
  "usage quotidien",
] as const;

export const OCCASIONS = [
  "quotidien",
  "travail",
  "université",
  "soirée",
  "mariage",
  "Aïd",
  "Ramadan",
  "rendez-vous",
  "cadeau",
] as const;

export const SEASONS = ["printemps", "été", "automne", "hiver", "toutes saisons"] as const;

export const SCENT_FAMILIES = [
  "frais / hespéridé",
  "floral",
  "boisé",
  "oriental / ambré",
  "gourmand / sucré",
  "aquatique",
  "épicé",
  "cuir / tabac",
  "musqué",
] as const;

export const LONGEVITY = ["faible", "moyenne", "longue", "très longue", "غير مؤكد"] as const;

export const PROJECTION = ["discrète", "modérée", "forte", "غير مؤكد"] as const;

export const PRICE_POSITIONING = ["budget", "milieu de gamme", "premium", "luxe"] as const;

export const OBJECTION_PRESETS = [
  "السعر غالي",
  "ما نعرفش واش راح يجيني الريحة",
  "خايف يكون تقليد",
  "الثبات ضعيف؟",
  "التوصيل يتأخر",
  "ما نثقش في الدفع عند الاستلام",
] as const;

export const TRUST_PRESETS = [
  "الدفع عند الاستلام",
  "توصيل 58 ولاية",
  "منتج أصلي مضمون",
  "إمكانية الفحص قبل الدفع",
  "دعم واتساب مباشر",
] as const;

export const CONFIDENCE_LABEL: Record<ProductMarketing["data_confidence"], string> = {
  unverified: "غير مؤكدة",
  partial: "جزئية",
  verified: "مؤكدة",
};

/* ------------------------------ Filter helper ------------------------------ */

export type MarketingFilters = {
  q?: string;
  audience_gender?: string;
  audience_type?: string;
  occasion?: string;
  season?: string;
  scent_family?: string;
  price_positioning?: string;
  longevity?: string;
  projection?: string;
  confidence?: string;
  hasData?: "with" | "without" | "";
};

export function matchesMarketing(m: ProductMarketing | undefined, f: MarketingFilters): boolean {
  if (f.hasData === "with" && !m) return false;
  if (f.hasData === "without" && m) return false;
  const has = (arr: string[] | undefined, v?: string) => !v || (arr ?? []).includes(v);
  if (!m) {
    return !(
      f.audience_gender ||
      f.audience_type ||
      f.occasion ||
      f.season ||
      f.scent_family ||
      f.price_positioning ||
      f.longevity ||
      f.projection ||
      (f.confidence && f.confidence !== "")
    );
  }
  if (f.audience_gender && m.audience_gender !== f.audience_gender) return false;
  if (!has(m.audience_type, f.audience_type)) return false;
  if (!has(m.occasions, f.occasion)) return false;
  if (!has(m.season, f.season)) return false;
  if (!has(m.scent_family, f.scent_family)) return false;
  if (f.price_positioning && m.price_positioning !== f.price_positioning) return false;
  if (f.longevity && m.longevity !== f.longevity) return false;
  if (f.projection && m.projection !== f.projection) return false;
  if (f.confidence && m.data_confidence !== f.confidence) return false;
  return true;
}

/* ------------------------------ Work lists ------------------------------ */

export type WorkList = {
  id: string;
  name: string;
  createdAt: string;
  filters: MarketingFilters;
  productIds: string[];
};

const WORKLIST_KEY = "store.marketing.worklists";

export function loadWorkLists(): WorkList[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WORKLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as WorkList[]) : [];
  } catch {
    return [];
  }
}

export function saveWorkLists(lists: WorkList[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WORKLIST_KEY, JSON.stringify(lists));
}

/**
 * Reusable brief consumed later by ad/copy generators (Meta, TikTok, PDP copy).
 * Only fields actually filled by the admin are included.
 */
export function marketingBrief(productName: string, m: ProductMarketing): string {
  const lines: string[] = [`# ${productName}`];
  const push = (label: string, v?: string | null) => v && lines.push(`${label}: ${v}`);
  const list = (label: string, v?: string[]) =>
    v?.length && lines.push(`${label}: ${v.join(" | ")}`);

  const age = [m.audience_age_min, m.audience_age_max].filter((x) => x != null).join("-");
  push("Audience (âge)", age || null);
  push("Audience (genre)", m.audience_gender);
  list("Type de client", m.audience_type);
  push("Problème / besoin", m.customer_problem);
  list("Motivations d'achat", m.purchase_motivation);
  list("Bénéfices clés", m.key_benefits);
  push("Résultat désiré", m.desired_result);
  list("Objections", m.objections);
  list("Points de confiance", m.trust_points);
  list("Hooks", m.hooks);
  list("Mots-clés", m.keywords);
  list("Tags marketing", m.marketing_tags);
  list("Occasions", m.occasions);
  list("Saison", m.season);
  list("Famille olfactive", m.scent_family);
  push("Tenue", m.longevity);
  push("Sillage", m.projection);
  push("Positionnement prix", m.price_positioning);
  list("Alternatives / concurrents", m.competitors);
  if (m.ad_angles.length) {
    lines.push("Angles publicitaires:");
    m.ad_angles.forEach((a, i) =>
      lines.push(
        `  ${i + 1}. ${a.title}${a.channel ? ` [${a.channel}]` : ""} — ${a.angle}${a.hook ? ` (hook: ${a.hook})` : ""}`,
      ),
    );
  }
  push("Notes", m.notes);
  lines.push(`Fiabilité des données: ${CONFIDENCE_LABEL[m.data_confidence]}`);
  return lines.join("\n");
}
