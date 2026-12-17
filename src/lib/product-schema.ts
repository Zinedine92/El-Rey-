// Shared Product / Merchant listing structured data.
// Only real store policies are described here — no invented ratings,
// no invented prices, no placeholder properties.
import { WILAYAS } from "./wilayas";

export const SITE_URL = "https://isaacparfum.online";

// Real shipping cost range across the 58 wilayas (stopdesk min → home max).
const RATES = WILAYAS.flatMap((w) => [w.home, w.desk]);
const MIN_RATE = Math.min(...RATES);
const MAX_RATE = Math.max(...RATES);

/** Real nationwide delivery: 58 wilayas, 24–72 hours depending on the wilaya, COD. */
export const SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: {
    "@type": "MonetaryAmount",
    minValue: MIN_RATE,
    maxValue: MAX_RATE,
    currency: "DZD",
  },
  shippingDestination: {
    "@type": "DefinedRegion",
    addressCountry: "DZ",
  },
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: {
      "@type": "QuantitativeValue",
      minValue: 0,
      maxValue: 0,
      unitCode: "HUR",
    },
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: 24,
      maxValue: 72,
      unitCode: "HUR",
    },
  },
} as const;

/**
 * Real return policy: the customer inspects the parcel before paying
 * (cash on delivery) and may refuse it at that moment. There is no
 * post-payment return window, so the accurate Schema.org category is
 * MerchantReturnNotPermitted.
 */
export const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "DZ",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  merchantReturnLink: `${SITE_URL}/returns`,
} as const;

/**
 * Real customer review, as stored by the shop. There is no review storage
 * yet, so nothing populates this today and no rating node is emitted.
 * Never fill it with generated or sample content: Google treats invented
 * ratings as spam and can drop the whole rich result.
 */
export type ProductReviewInput = {
  author: string;
  rating: number;
  body?: string | null;
  datePublished?: string | null;
};

export type ProductSchemaInput = {
  slug: string;
  name: string;
  description: string;
  images?: string[] | null;
  brand?: string | null;
  category?: string | null;
  price: number | string;
  stock?: number | null;
  size_ml?: number | null;
  /** Size variants, when the product has them. */
  variants?:
    | {
        size_ml: number;
        label?: string | null;
        price: number | string;
        stock?: number | null;
        sku?: string | null;
      }[]
    | null;
  /** Only real, stored customer reviews. Leave empty when there are none. */
  reviews?: ProductReviewInput[] | null;
};

/**
 * Emits aggregateRating + review ONLY from real stored reviews.
 * With no reviews the properties are omitted entirely, which is valid for
 * Product snippets and Merchant listings (they are optional fields).
 */
function buildRatingNodes(reviews?: ProductReviewInput[] | null) {
  const valid = (reviews ?? []).filter(
    (r) => Number.isFinite(r.rating) && r.rating > 0 && r.author?.trim(),
  );
  if (valid.length === 0) return {};
  const value = valid.reduce((s, r) => s + Number(r.rating), 0) / valid.length;
  return {
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: Math.round(value * 10) / 10,
      reviewCount: valid.length,
      bestRating: 5,
      worstRating: 1,
    },
    review: valid.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      ...(r.body ? { reviewBody: r.body } : {}),
      ...(r.datePublished ? { datePublished: r.datePublished } : {}),
    })),
  };
}

/** Single, valid Product JSON-LD node for a product page. */
export function buildProductJsonLd(p: ProductSchemaInput, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images ?? [],
    sku: p.slug,
    url,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.category ? { category: p.category } : {}),
    ...(p.size_ml
      ? {
          size: `${p.size_ml} ml`,
          additionalProperty: [
            { "@type": "PropertyValue", name: "Volume", value: `${p.size_ml} ml` },
          ],
        }
      : {}),
    offers: buildOffers(p, url),
    ...buildRatingNodes(p.reviews),
  };
}

const OFFER_BASE = (url: string) => ({
  itemCondition: "https://schema.org/NewCondition",
  priceCurrency: "DZD",
  url,
  seller: { "@type": "Organization", name: "ISAAC PARADISE DE PARFUM" },
  shippingDetails: SHIPPING_DETAILS,
  hasMerchantReturnPolicy: RETURN_POLICY,
});

/**
 * One Offer for a simple product, or an AggregateOffer listing every size.
 * Every offer points at the single canonical product URL — sizes never get
 * their own indexable page.
 */
function buildOffers(p: ProductSchemaInput, url: string) {
  const variants = (p.variants ?? []).filter((v) => Number(v.price) > 0);
  if (variants.length > 0) {
    const prices = variants.map((v) => Number(v.price));
    return {
      "@type": "AggregateOffer",
      priceCurrency: "DZD",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: variants.length,
      availability: variants.some((v) => (v.stock ?? 0) > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url,
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "ISAAC PARADISE DE PARFUM" },
      shippingDetails: SHIPPING_DETAILS,
      hasMerchantReturnPolicy: RETURN_POLICY,
      offers: variants.map((v) => ({
        "@type": "Offer",
        name: v.label || `${v.size_ml} ml`,
        sku: v.sku || `${p.slug}-${v.size_ml}ml`,
        price: Number(v.price),
        availability:
          (v.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        ...OFFER_BASE(url),
      })),
    };
  }
  return {
    "@type": "Offer",
    price: p.price,
    availability:
      (p.stock ?? 0) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    ...OFFER_BASE(url),
  };
}
