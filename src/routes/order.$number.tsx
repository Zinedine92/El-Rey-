import { STORE } from "@/config/store";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

export const Route = createFileRoute("/order/$number")({
  head: () => ({
    meta: [
      { title: `Confirmation de commande — ${STORE.name}` },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderConfirmPage,
});

function OrderConfirmPage() {
  const { number } = Route.useParams();
  const { lang } = useLang();
  return (
    <div className="lux-dark min-h-[80vh] text-ivory flex flex-col items-center justify-center max-w-xl mx-auto px-6 py-24 md:py-32 text-center">
      <CheckCircle2 className="size-16 mx-auto text-gold mb-6" />
      <h1 className="font-serif text-3xl md:text-4xl mb-4 text-gradient-gold">
        {tr("order_confirmed", lang)}
      </h1>
      <p className="text-ivory/60 mb-8">{tr("order_thanks", lang)}</p>
      <div className="inline-block bg-onyx/60 ring-1 ring-gold/25 px-8 py-4">
        <p className="text-[10px] uppercase tracking-widest text-gold/60 mb-1">
          {tr("order_number", lang)}
        </p>
        <p className="font-serif text-2xl text-gold">{number}</p>
      </div>
      <div className="mt-10">
        <Link
          to="/"
          className="inline-block btn-gold px-8 py-4 text-xs uppercase tracking-widest font-bold"
        >
          {tr("back_home", lang)}
        </Link>
      </div>
    </div>
  );
}
