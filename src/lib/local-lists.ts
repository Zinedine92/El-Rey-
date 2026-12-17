import * as React from "react";

/** Local-only (no account) lists: recently viewed + wishlist. */

const RECENT_KEY = "store-recent-v1";
const WISH_KEY = "store-wishlist-v1";
const MAX_RECENT = 12;

function read(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage may be unavailable (private mode) */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(`local-list:${key}`));
}

function useLocalList(key: string) {
  const [list, setList] = React.useState<string[]>([]);
  React.useEffect(() => {
    setList(read(key));
    const sync = () => setList(read(key));
    window.addEventListener(`local-list:${key}`, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(`local-list:${key}`, sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);
  return list;
}

/* ---------- Recently viewed (stores product slugs) ---------- */

export function pushRecent(slug: string) {
  if (!slug) return;
  const next = [slug, ...read(RECENT_KEY).filter((s) => s !== slug)].slice(0, MAX_RECENT);
  write(RECENT_KEY, next);
}

export const useRecentSlugs = () => useLocalList(RECENT_KEY);

/* ---------- Wishlist (stores product ids) ---------- */

export function useWishlist() {
  const ids = useLocalList(WISH_KEY);
  const toggle = React.useCallback((id: string) => {
    const cur = read(WISH_KEY);
    write(WISH_KEY, cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur]);
  }, []);
  const has = React.useCallback((id: string) => ids.includes(id), [ids]);
  return { ids, toggle, has, count: ids.length };
}
