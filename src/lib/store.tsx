import * as React from "react";
import type { Lang } from "./i18n";

// ---------- Language ----------
type LangCtx = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = React.createContext<LangCtx>({ lang: "ar", setLang: () => {} });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = React.useState<Lang>("ar");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("lang") as Lang | null;
    if (saved && ["ar", "fr", "en"].includes(saved)) setLangState(saved);
  }, []);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = React.useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => React.useContext(LangContext);

// ---------- Cart ----------
export type CartItem = {
  product_id: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  size_ml?: number | null;
  /** Selected size variant (null for products without variants). */
  variant_id?: string | null;
  variant_label?: string | null;
  quantity: number;
};

/** Unique line key: same product in two different sizes = two lines. */
export function cartKey(i: { product_id: string; variant_id?: string | null }) {
  return `${i.product_id}::${i.variant_id ?? ""}`;
}

type CartCtx = {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  remove: (key: string) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  /** True once the saved cart has been restored from localStorage. */
  hydrated: boolean;
};

const CartContext = React.createContext<CartCtx>({
  items: [],
  add: () => {},
  remove: () => {},
  setQty: () => {},
  clear: () => {},
  count: 0,
  subtotal: 0,
  hydrated: false,
});

const STORAGE_KEY = "el-rey-parfum-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Older carts have no variant fields — keep them valid.
        if (Array.isArray(parsed)) {
          setItems(
            parsed.map((i: any) => ({
              ...i,
              variant_id: i.variant_id ?? null,
              variant_label: i.variant_label ?? null,
            })),
          );
        }
      }
    } catch {
      /* corrupt or unavailable storage — start with an empty cart */
    }
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage full or blocked — cart still works in memory */
    }
  }, [items, hydrated]);

  const add: CartCtx["add"] = (item, qty = 1) => {
    const key = cartKey(item);
    setItems((prev) => {
      const idx = prev.findIndex((p) => cartKey(p) === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          ...item,
          variant_id: item.variant_id ?? null,
          variant_label: item.variant_label ?? null,
          quantity: qty,
        },
      ];
    });
  };
  const remove: CartCtx["remove"] = (key) => setItems((p) => p.filter((i) => cartKey(i) !== key));
  const setQty: CartCtx["setQty"] = (key, qty) =>
    setItems((p) => p.map((i) => (cartKey(i) === key ? { ...i, quantity: Math.max(1, qty) } : i)));
  const clear = () => setItems([]);

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.quantity * i.price, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, setQty, clear, count, subtotal, hydrated }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => React.useContext(CartContext);

// ---------- Formatting ----------
export function formatDZD(value: number, lang: Lang): string {
  const formatted = new Intl.NumberFormat(lang === "ar" ? "ar-DZ" : "fr-DZ").format(value);
  return lang === "ar" ? `${formatted} دج` : `${formatted} DZD`;
}
