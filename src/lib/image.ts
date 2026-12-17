/**
 * Returns a resized, modern-format (WebP when the browser supports it) version
 * of a photo stored in the store's image storage. Other URLs are returned as-is.
 * The picture itself is unchanged — only its delivered size/format.
 */
export function optimizedImage(url: string | null | undefined, width: number, quality = 75) {
  if (!url) return url ?? undefined;
  const marker = "/storage/v1/object/public/";
  if (!url.includes(marker)) return url;
  const base = url.replace(marker, "/storage/v1/render/image/public/");
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}width=${width}&quality=${quality}&resize=contain`;
}

/** srcset for responsive product photos. */
export function optimizedSrcSet(url: string | null | undefined, widths: number[]) {
  if (!url || !url.includes("/storage/v1/object/public/")) return undefined;
  return widths.map((w) => `${optimizedImage(url, w)} ${w}w`).join(", ");
}
