import { STORE } from "@/config/store";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, X } from "lucide-react";
import { useLang, useCart, formatDZD, cartKey } from "@/lib/store";
import { tr } from "@/lib/i18n";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: `Panier — ${STORE.name}` },
      {
        name: "description",
        content:
          `Consultez votre panier ${STORE.name}, modifiez les quantités et finalisez votre commande avec paiement à la livraison partout en Algérie.`,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { lang } = useLang();
  const { items, remove, setQty, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="lux-dark min-h-[70vh] text-ivory flex flex-col items-center justify-center px-6 py-24 md:py-32 text-center">
        <h1 className="font-serif text-3xl md:text-4xl mb-4 text-gradient-gold">
          {tr("empty_cart", lang)}
        </h1>
        <Link
          to="/shop"
          className="inline-block mt-6 btn-gold px-8 py-4 text-xs uppercase tracking-widest font-bold"
        >
          {tr("continue_shopping", lang)}
        </Link>
      </div>
    );
  }

  return (
    <div className="lux-dark min-h-screen text-ivory">
      <div className="max-w-5xl mx-auto px-6 md:px-8 py-12 md:py-20">
        <h1 className="font-serif text-3xl md:text-4xl mb-2">{tr("cart", lang)}</h1>
        <div className="gold-rule w-24 mb-10" />

        <div className="grid lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 divide-y divide-gold/15">
            {items.map((item) => (
              <div key={cartKey(item)} className="py-6 flex gap-4 items-center">
                <div className="size-20 md:size-24 bg-onyx overflow-hidden flex-shrink-0 ring-1 ring-gold/20">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to="/products/$slug"
                    params={{ slug: item.slug }}
                    className="font-serif text-lg block truncate text-ivory hover:text-gold transition"
                  >
                    {item.name}
                  </Link>
                  <p className="text-[10px] uppercase tracking-widest text-gold/70 mt-1">
                    {item.variant_label || (item.size_ml ? `${item.size_ml}ml` : "")}
                    {item.variant_label || item.size_ml ? ` · ${formatDZD(item.price, lang)}` : ""}
                  </p>
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      aria-label={tr("decrease_qty", lang)}
                      onClick={() => setQty(cartKey(item), item.quantity - 1)}
                      className="size-7 border border-gold/25 grid place-items-center text-ivory hover:border-gold hover:text-gold transition"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="text-sm w-6 text-center text-ivory">{item.quantity}</span>
                    <button
                      aria-label={tr("increase_qty", lang)}
                      onClick={() => setQty(cartKey(item), item.quantity + 1)}
                      className="size-7 border border-gold/25 grid place-items-center text-ivory hover:border-gold hover:text-gold transition"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>
                <div className="text-end">
                  <p className="font-bold text-ivory">
                    {formatDZD(item.price * item.quantity, lang)}
                  </p>
                  <button
                    onClick={() => remove(cartKey(item))}
                    className="text-xs text-ivory/40 hover:text-destructive mt-2 inline-flex items-center gap-1 transition"
                  >
                    <X className="size-3" /> {tr("remove", lang)}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="bg-onyx/60 ring-1 ring-gold/20 p-6 md:p-8 self-start space-y-4">
            <div className="flex justify-between text-sm text-ivory/80">
              <span>{tr("subtotal", lang)}</span>
              <span>{formatDZD(subtotal, lang)}</span>
            </div>
            <div className="flex justify-between text-sm text-ivory/50">
              <span>{tr("shipping", lang)}</span>
              <span>{tr("free_shipping_hint", lang)}</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-4 border-t border-gold/15 text-ivory">
              <span>{tr("total", lang)}</span>
              <span className="text-gold">{formatDZD(subtotal, lang)}</span>
            </div>
            <Link
              to="/checkout"
              className="block w-full btn-gold py-4 text-center text-xs uppercase tracking-widest font-bold mt-6"
            >
              {tr("proceed_checkout", lang)}
            </Link>
            <p className="text-[10px] text-center text-ivory/40">{tr("pay_on_receipt", lang)}</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
