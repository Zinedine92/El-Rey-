import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  Truck,
  Banknote,
  Star,
  Sparkles,
  Award,
  Clock,
  ArrowRight,
} from "lucide-react";
import { useLang } from "@/lib/store";
import { useProducts } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/promo")({
  head: () => ({
    meta: [
      { title: "Parfums de luxe — Offre exclusive | ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Découvrez nos parfums signature. Paiement à la livraison, 58 wilayas, livraison 24-72h. Offre limitée.",
      },
      { property: "og:title", content: "Parfums de luxe — Offre exclusive" },
      {
        property: "og:description",
        content: "Parfums signature ISAAC PARADISE DE PARFUM. Paiement à la livraison.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://isaacparfum.online/promo" },
    ],
    links: [{ rel: "canonical", href: "https://isaacparfum.online/promo" }],
  }),
  component: PromoLanding,
});

function PromoLanding() {
  const { lang } = useLang();
  const { data: featured } = useProducts({ featured: true });

  return (
    <div>
      {/* Urgency strip */}
      <div className="bg-emerald-deep text-emerald-cream text-center py-2 text-[11px] uppercase tracking-[0.3em] flex items-center justify-center gap-2 flex-wrap px-4">
        <Clock className="w-3 h-3" />
        Offre exclusive · Livraison 58 wilayas · Paiement à la livraison
      </div>

      {/* Hero */}
      <header className="relative min-h-[85vh] flex items-center overflow-hidden bg-emerald-deep">
        <img
          src={heroImg}
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          alt="Parfum de luxe ISAAC PARADISE DE PARFUM sur dune"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-deep via-emerald-deep/70 to-emerald-deep/20" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-8 py-20 w-full grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-emerald-cream space-y-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 text-emerald-gold text-[11px] uppercase tracking-[0.3em] border border-emerald-gold/30 px-3 py-1.5">
              <Sparkles className="w-3 h-3" /> Édition limitée
            </span>
            <h1 className="font-serif text-5xl md:text-7xl leading-[0.95]">
              Le parfum
              <br />
              <span className="italic text-emerald-gold">qui marque</span>
              <br />
              les esprits
            </h1>
            <p className="text-emerald-cream/80 text-lg max-w-md leading-relaxed">
              Maison de haute parfumerie algérienne. Tenue 24h, sillage envoûtant, livré chez vous
              avec paiement à la réception.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2 bg-emerald-gold text-emerald-deep px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-emerald-cream transition"
              >
                Commander maintenant <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href="#produits"
                className="inline-flex items-center justify-center bg-transparent border border-emerald-cream/30 text-emerald-cream px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-emerald-cream/10 transition"
              >
                Voir la collection
              </a>
            </div>

            {/* Social proof inline */}
            <div className="flex items-center gap-4 pt-6">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full bg-emerald-gold border-2 border-emerald-deep flex items-center justify-center text-emerald-deep text-xs font-bold"
                  >
                    {String.fromCharCode(64 + i)}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex gap-0.5 text-emerald-gold">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-current" />
                  ))}
                </div>
                <p className="text-[11px] text-emerald-cream/70 mt-0.5">+1200 clients en Algérie</p>
              </div>
            </div>
          </div>

          {/* Promise card */}
          <div className="hidden lg:block">
            <div className="bg-emerald-cream/10 backdrop-blur-sm border border-emerald-gold/20 p-8 space-y-5">
              <p className="text-emerald-gold text-[11px] uppercase tracking-[0.3em]">
                Notre garantie
              </p>
              {[
                { icon: Truck, t: "Livraison 24-72h", d: "Partout en Algérie" },
                { icon: Banknote, t: "Payez à la livraison", d: "Aucun acompte requis" },
                { icon: ShieldCheck, t: "100% authentique", d: "Fabriqué à Alger" },
                { icon: Award, t: "Tenue 24h", d: "Sillage longue durée" },
              ].map((b) => (
                <div key={b.t} className="flex gap-4 items-start text-emerald-cream">
                  <b.icon className="w-6 h-6 text-emerald-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm">{b.t}</p>
                    <p className="text-emerald-cream/60 text-xs">{b.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Benefits strip (mobile-visible) */}
      <section className="bg-emerald-cream py-8 lg:hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-3 gap-4 text-center">
          {[
            { icon: Truck, t: "Livraison 24-72h" },
            { icon: Banknote, t: "Paiement livraison" },
            { icon: ShieldCheck, t: "100% authentique" },
          ].map((b) => (
            <div key={b.t} className="space-y-2">
              <b.icon className="w-6 h-6 text-emerald-deep mx-auto" />
              <p className="text-[11px] font-bold text-emerald-deep leading-tight">{b.t}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section id="produits" className="max-w-7xl mx-auto px-6 md:px-8 py-20 md:py-24">
        <div className="text-center mb-12 md:mb-16">
          <p className="text-emerald text-[11px] uppercase tracking-[0.3em] mb-3">
            Nos best-sellers
          </p>
          <h2 className="font-serif text-4xl md:text-5xl text-emerald-deep mb-3">
            Parfums signature
          </h2>
          <p className="text-ivory/60 max-w-md mx-auto">
            Choisissez le vôtre. Cliquez pour commander en 60 secondes.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
          {featured?.slice(0, 6).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <div className="text-center mt-12">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 border-b-2 border-emerald-deep text-emerald-deep px-2 py-1 text-xs uppercase tracking-widest hover:border-emerald-gold hover:text-emerald transition"
          >
            Voir toute la collection <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-emerald-deep text-emerald-cream py-20 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-emerald-gold text-[11px] uppercase tracking-[0.3em] text-center mb-3">
            Simple comme bonjour
          </p>
          <h2 className="font-serif text-3xl md:text-5xl text-center mb-14">
            Commandez en 3 étapes
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                n: "01",
                t: "Choisissez votre parfum",
                d: "Parcourez notre collection et sélectionnez votre signature.",
              },
              {
                n: "02",
                t: "Remplissez vos coordonnées",
                d: "Nom, téléphone, wilaya — moins d'une minute.",
              },
              {
                n: "03",
                t: "Payez à la livraison",
                d: "Le livreur vient chez vous. Vous payez quand vous recevez.",
              },
            ].map((s) => (
              <div key={s.n} className="space-y-3 border-l-2 border-emerald-gold/40 ps-6">
                <span className="font-serif text-5xl text-emerald-gold/80">{s.n}</span>
                <h3 className="font-serif text-2xl">{s.t}</h3>
                <p className="text-emerald-cream/70 text-sm leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="max-w-6xl mx-auto px-6 py-20 md:py-24">
        <p className="text-emerald text-[11px] uppercase tracking-[0.3em] text-center mb-3">
          Témoignages
        </p>
        <h2 className="font-serif text-3xl md:text-5xl text-center text-emerald-deep mb-12">
          +1200 clients conquis
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              name: "Amine B.",
              city: "Alger",
              text: "Le sillage est incroyable, je reçois des compliments tous les jours. Livraison en 24h, sans souci.",
            },
            {
              name: "Sarah K.",
              city: "Oran",
              text: "Le parfum est exactement comme décrit. Tenue très longue, je recommande à toutes mes amies.",
            },
            {
              name: "Yacine M.",
              city: "Constantine",
              text: "Service impeccable. Paiement à la réception, livraison rapide. Je commanderai à nouveau.",
            },
          ].map((r) => (
            <div
              key={r.name}
              className="bg-emerald-cream border border-emerald-deep/10 p-6 space-y-3"
            >
              <div className="flex gap-1 text-emerald-gold">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <p className="text-sm text-ivory/70 leading-relaxed italic">"{r.text}"</p>
              <div className="pt-2 border-t border-emerald-deep/10">
                <span className="text-xs font-bold text-emerald-deep">{r.name}</span>
                <span className="text-xs text-ivory/70"> · {r.city}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-gradient-to-br from-emerald-deep to-emerald py-20">
        <div className="max-w-3xl mx-auto px-6 text-center space-y-6">
          <Sparkles className="w-10 h-10 text-emerald-gold mx-auto" />
          <h2 className="font-serif text-4xl md:text-5xl text-emerald-cream">
            Prêt à trouver votre signature ?
          </h2>
          <p className="text-emerald-cream/80">
            Offre limitée. Livraison gratuite à Alger pour les commandes du jour.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-emerald-gold text-emerald-deep px-10 py-5 text-sm font-bold uppercase tracking-widest hover:bg-emerald-cream transition"
          >
            Commander maintenant <ArrowRight className="w-4 h-4" />
          </Link>
          <p className="text-[11px] text-emerald-cream/60 uppercase tracking-widest">
            Paiement à la livraison · 58 wilayas
          </p>
        </div>
      </section>
    </div>
  );
}
