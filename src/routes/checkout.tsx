import { STORE } from "@/config/store";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { z } from "zod";
import { toast } from "sonner";
import { useLang, useCart, formatDZD } from "@/lib/store";
import { tr } from "@/lib/i18n";
import { WILAYAS, wilayaByCode } from "@/lib/wilayas";
import { appendOrderToSheet } from "@/lib/sheets.functions";
import { createOrder } from "@/lib/orders.functions";
import { track, CURRENCY, itemPayload } from "@/lib/analytics";
import { waLink } from "@/lib/brand";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: `Commande — ${STORE.name}` },
      {
        name: "description",
        content: "Finalisez votre commande avec paiement à la livraison partout en Algérie.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Name too short").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^0[5-7][0-9]{8}$/, "Invalid Algerian phone (05/06/07XXXXXXXX)"),
  wilaya_code: z.string().min(1),
  commune: z.string().trim().min(1).max(120),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  shipping_method: z.enum(["home", "desk"]),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

const inputCls =
  "w-full border-b border-gold/25 py-2 focus:border-gold outline-none text-sm bg-transparent text-ivory placeholder-ivory/40";
const fieldLabelCls = "text-[10px] uppercase tracking-widest font-bold mb-2 block text-gold/70";

function CheckoutPage() {
  const { lang } = useLang();
  const { items, subtotal, clear, hydrated } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = React.useState(false);

  const [form, setForm] = React.useState({
    customer_name: "",
    phone: "",
    wilaya_code: "16",
    commune: "",
    address: "",
    shipping_method: "home" as "home" | "desk",
    notes: "",
  });

  const wilaya = wilayaByCode(form.wilaya_code);
  const shippingCost = wilaya ? (form.shipping_method === "home" ? wilaya.home : wilaya.desk) : 0;
  const total = subtotal + shippingCost;

  // Guard: after a successful order the cart is cleared on purpose — do not
  // bounce the customer back to /cart before the confirmation page loads.
  // Wait for the saved cart to hydrate first: on a fresh page load (e.g. a
  // refresh) the cart is still empty until localStorage is read.
  const orderPlacedRef = React.useRef(false);
  React.useEffect(() => {
    if (!hydrated) return;
    if (items.length === 0 && !orderPlacedRef.current) navigate({ to: "/cart" });
  }, [items.length, hydrated, navigate]);

  const beganRef = React.useRef(false);
  React.useEffect(() => {
    if (beganRef.current || items.length === 0) return;
    beganRef.current = true;
    track("begin_checkout", {
      currency: CURRENCY,
      value: subtotal,
      items: items.map((i) =>
        itemPayload({
          id: i.product_id,
          name: i.name,
          price: i.price,
          variant: i.variant_label,
          quantity: i.quantity,
        }),
      ),
    });
  }, [items, subtotal]);

  /** Fallback only: lets a customer finish the order on WhatsApp if the form fails. */
  const waOrderText = () => {
    const lines = items.map(
      (i) => `• ${i.name}${i.variant_label ? ` (${i.variant_label})` : ""} ×${i.quantity}`,
    );
    return [
      lang === "ar"
        ? "سلام، حاب نطلب هاد العطور:"
        : lang === "fr"
          ? "Bonjour, je souhaite commander :"
          : "Hello, I would like to order:",
      ...lines,
      `${lang === "ar" ? "المجموع الفرعي" : "Sous-total"}: ${formatDZD(subtotal, lang)}`,
    ].join("\n");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (!wilaya) {
      toast.error("Select wilaya");
      return;
    }

    setSubmitting(true);
    try {
      const { id: orderId, order_number } = await createOrder({
        data: {
          customer_name: parsed.data.customer_name,
          phone: parsed.data.phone,
          wilaya_code: wilaya.code,
          commune: parsed.data.commune,
          address: parsed.data.address || null,
          shipping_method: parsed.data.shipping_method,
          notes: parsed.data.notes || null,
          items: items.map((i) => ({
            product_id: i.product_id,
            variant_id: i.variant_id ?? null,
            quantity: i.quantity,
          })),
        },
      });

      // Mirror to Google Sheets using DB values (server fetches them)
      appendOrderToSheet({ data: { order_id: orderId } }).catch((err) =>
        console.error("Google Sheets sync failed:", err),
      );

      // Fire purchase once per order — sessionStorage guard prevents double
      // counting if the user resubmits or the page re-renders after success.
      const purchaseKey = `purchase_tracked_${order_number}`;
      if (!sessionStorage.getItem(purchaseKey)) {
        sessionStorage.setItem(purchaseKey, "1");
        track("purchase", {
          transaction_id: order_number, // GA4 dedupes on transaction_id; Meta uses it as eventID
          order_id: orderId,
          order_total: total,
          currency: CURRENCY,
          value: total,
          shipping: shippingCost,
          items: items.map((i) =>
            itemPayload({
              id: i.product_id,
              name: i.name,
              price: i.price,
              variant: i.variant_label,
              quantity: i.quantity,
            }),
          ),
        });
      }

      orderPlacedRef.current = true;
      clear();
      navigate({ to: "/order/$number", params: { number: order_number } });
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lux-dark min-h-screen text-ivory">
      <div className="max-w-6xl mx-auto px-6 md:px-8 py-12 md:py-20">
        <h1 className="font-serif text-3xl md:text-4xl mb-2">{tr("checkout_title", lang)}</h1>
        <div className="gold-rule w-24 mb-10" />

        <form onSubmit={onSubmit} className="grid lg:grid-cols-5 gap-12">
          {/* Form */}
          <div className="lg:col-span-3 space-y-6 bg-onyx/50 ring-1 ring-gold/20 p-6 md:p-10">
            <Field label={tr("full_name", lang)}>
              <input
                required
                maxLength={120}
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className={inputCls}
              />
            </Field>

            <Field label={tr("phone", lang)}>
              <input
                required
                type="tel"
                placeholder="05XXXXXXXX"
                pattern="^0[5-7][0-9]{8}$"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label={tr("wilaya", lang)}>
                <select
                  value={form.wilaya_code}
                  onChange={(e) => setForm({ ...form, wilaya_code: e.target.value })}
                  className="w-full border-b border-gold/25 py-2 outline-none text-sm bg-obsidian text-ivory focus:border-gold"
                >
                  {WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {lang === "ar" ? w.name_ar : w.name_fr}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tr("commune", lang)}>
                <input
                  required
                  maxLength={120}
                  value={form.commune}
                  onChange={(e) => setForm({ ...form, commune: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label={tr("address", lang)}>
              <input
                maxLength={300}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={inputCls}
              />
            </Field>

            <Field label={tr("shipping_method", lang)}>
              <div className="flex gap-3 pt-2">
                {(["home", "desk"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setForm({ ...form, shipping_method: m })}
                    className={`flex-1 py-3 text-xs uppercase tracking-widest border transition ${
                      form.shipping_method === m
                        ? "bg-gold text-obsidian border-gold"
                        : "border-gold/25 text-ivory hover:border-gold hover:text-gold"
                    }`}
                  >
                    {m === "home" ? tr("ship_home", lang) : tr("ship_desk", lang)}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={tr("notes_optional", lang)}>
              <textarea
                maxLength={500}
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full border border-gold/20 p-3 text-sm bg-transparent text-ivory placeholder-ivory/40 focus:border-gold outline-none resize-none"
              />
            </Field>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-2">
            <div className="bg-obsidian ring-1 ring-gold/25 text-ivory p-6 md:p-8 sticky top-24 space-y-4">
              <h2 className="font-serif text-2xl mb-2 text-gradient-gold">{tr("total", lang)}</h2>
              <div className="gold-rule w-16" />

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {items.map((i) => (
                  <div
                    key={`${i.product_id}::${i.variant_id ?? ""}`}
                    className="flex justify-between text-sm"
                  >
                    <span className="text-ivory/60 truncate pr-2">
                      {i.name}
                      {i.variant_label ? ` — ${i.variant_label}` : ""} × {i.quantity}
                    </span>
                    <span className="text-ivory/90 whitespace-nowrap">
                      {formatDZD(i.price * i.quantity, lang)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gold/15 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-ivory/60">
                  <span>{tr("subtotal", lang)}</span>
                  <span>{formatDZD(subtotal, lang)}</span>
                </div>
                <div className="flex justify-between text-ivory/60">
                  <span>{tr("shipping", lang)}</span>
                  <span>{formatDZD(shippingCost, lang)}</span>
                </div>
                <div className="flex justify-between text-xl font-bold pt-3 border-t border-gold/15 text-gold">
                  <span>{tr("total", lang)}</span>
                  <span>{formatDZD(total, lang)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-gold py-4 text-xs font-bold uppercase tracking-widest disabled:opacity-50"
              >
                {submitting ? "…" : tr("confirm_order", lang)}
              </button>
              <p className="text-[10px] text-center text-ivory/40">{tr("pay_on_receipt", lang)}</p>
              <a
                href={waLink(waOrderText())}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-[11px] uppercase tracking-widest text-ivory/70 border border-ivory/20 py-3 hover:border-gold hover:text-gold transition"
              >
                {tr("order_on_wa", lang)}
              </a>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={fieldLabelCls}>{label}</span>
      {children}
    </label>
  );
}
