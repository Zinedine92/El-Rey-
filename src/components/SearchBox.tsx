import * as React from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useLang, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { useProducts, localizedName, type Product } from "@/lib/products";
import { track } from "@/lib/analytics";

function score(p: Product, q: string, name: string) {
  const hay = [
    name,
    p.name_ar,
    p.name_fr,
    p.name_en,
    p.brand ?? "",
    p.category ?? "",
    ...(p.tags ?? []),
    ...(p.notes_top ?? []),
  ]
    .join(" ")
    .toLowerCase();
  if (!hay.includes(q)) return 0;
  if (name.toLowerCase().startsWith(q)) return 3;
  if ((p.brand ?? "").toLowerCase().includes(q)) return 2;
  return 1;
}

/** Header search with instant suggestions from real catalog data. */
export function SearchBox() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const { data: products } = useProducts();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const boxRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const query = q.trim().toLowerCase();
  const results = React.useMemo(() => {
    if (query.length < 2) return [];
    return (products ?? [])
      .map((p) => ({ p, name: localizedName(p, lang), s: 0 }))
      .map((r) => ({ ...r, s: score(r.p, query, r.name) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6);
  }, [products, query, lang]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    track("search", { search_term: query });
    setOpen(false);
    navigate({ to: "/shop", search: { q: q.trim(), page: 1 } as never });
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={tr("search", lang)}
        aria-expanded={open}
        className="grid place-items-center size-9 text-ivory/85 hover:text-gold transition-colors"
      >
        {open ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-[72px] sm:absolute sm:inset-x-auto sm:top-11 sm:end-0 sm:w-[22rem] z-50 bg-obsidian border border-gold/25 shadow-2xl shadow-black/60">
          <form onSubmit={submit} className="p-3 border-b border-gold/15">
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tr("search_placeholder", lang)}
              className="w-full bg-transparent text-sm text-ivory placeholder-ivory/40 outline-none py-2"
            />
          </form>

          {query.length >= 2 && (
            <div className="max-h-[60vh] overflow-y-auto">
              {results.length === 0 ? (
                <p className="px-4 py-5 text-sm text-ivory/55">{tr("search_no_results", lang)}</p>
              ) : (
                <>
                  <ul>
                    {results.map(({ p, name }) => (
                      <li key={p.id}>
                        <Link
                          to="/products/$slug"
                          params={{ slug: p.slug }}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 px-3 py-2.5 hover:bg-ivory/[0.06] transition"
                        >
                          <span className="size-11 shrink-0 bg-charcoal overflow-hidden">
                            {p.images?.[0] && (
                              <img
                                src={p.images[0]}
                                alt=""
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm text-ivory truncate">{name}</span>
                            <span className="block text-xs text-gold">
                              {formatDZD(p.price, lang)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={submit as never}
                    className="w-full text-center py-3 text-[11px] uppercase tracking-widest text-gold border-t border-gold/15 hover:bg-gold/10"
                  >
                    {tr("search_all_results", lang)}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
