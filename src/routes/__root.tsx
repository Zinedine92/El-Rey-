import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { LanguageProvider, CartProvider } from "@/lib/store";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { GooglePixel } from "@/components/GooglePixel";
import { MetaPixel } from "@/components/MetaPixel";
import { GoogleTagManager } from "@/components/GoogleTagManager";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { WhatsAppClickTracker } from "@/components/WhatsAppClickTracker";
import { isAdminPath } from "@/lib/tracking-runtime";

import { Toaster } from "sonner";

function NotFoundComponent() {
  return (
    <div className="lux-dark flex min-h-[70vh] items-center justify-center px-6 py-20 text-ivory">
      <div className="max-w-md text-center">
        <p className="text-gold text-[11px] uppercase tracking-[0.4em] mb-4">
          ISAAC PARADISE DE PARFUM
        </p>
        <h1 className="text-6xl md:text-7xl font-serif text-gold">404</h1>
        <p className="mt-4 font-serif text-2xl">Page introuvable · الصفحة غير موجودة</p>
        <p className="mt-3 text-sm text-ivory/70">
          الرابط الذي فتحته غير متوفر. ارجع إلى الرئيسية أو تصفح المتجر.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-gold px-8 py-4 text-xs font-bold uppercase tracking-widest">
            الرئيسية · Accueil
          </Link>
          <Link
            to="/shop"
            className="border border-ivory/30 px-8 py-4 text-xs font-bold uppercase tracking-widest hover:border-gold hover:text-gold transition"
          >
            المتجر · Boutique
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">Something went wrong</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : String(error)}
        </p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 bg-obsidian text-white px-6 py-3 text-xs uppercase tracking-widest"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: ({ location, preload }) => {
    if (typeof window === "undefined" || preload) return;
    const admin = isAdminPath(location.pathname);
    // A fresh document prevents already-loaded third-party SDKs observing admin navigation.
    window.__isaacTrackingDocumentAdmin ??= isAdminPath(window.location.pathname);
    if (window.__isaacTrackingDocumentAdmin !== admin) {
      throw redirect({ href: location.href, reloadDocument: true });
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ISAAC PARADISE DE PARFUM — Parfums de luxe en Algérie" },
      {
        name: "description",
        content:
          "ISAAC PARADISE DE PARFUM : maison de haute parfumerie en Algérie. Livraison 58 wilayas, paiement à la livraison.",
      },
      { name: "author", content: "ISAAC PARADISE DE PARFUM" },
      { property: "og:site_name", content: "ISAAC PARADISE DE PARFUM" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "ar_DZ" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0A0A0A" },
      { name: "google-site-verification", content: "skcpJTPQhtpKOUYv9AISwFljx4ETTryV7Z9D05ESlts" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },

      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;600;700&family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              name: "ISAAC PARADISE DE PARFUM",
              url: "https://isaacparfum.online",
              logo: "https://isaacparfum.online/__l5e/assets-v1/a71c625e-1067-4fd9-a150-af12df85a18f/isaak-logo.png",
              description: "Maison de haute parfumerie en Algérie.",
            },
            {
              "@type": "WebSite",
              name: "ISAAC PARADISE DE PARFUM",
              url: "https://isaacparfum.online",
            },
            {
              "@type": "LocalBusiness",
              name: "ISAAC PARADISE DE PARFUM",
              image:
                "https://isaacparfum.online/__l5e/assets-v1/a71c625e-1067-4fd9-a150-af12df85a18f/isaak-logo.png",
              url: "https://isaacparfum.online",
              email: "contact@isaacparadiseparfum.dz",
              priceRange: "$$",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Alger",
                addressLocality: "Alger",
                addressCountry: "DZ",
              },
              areaServed: "DZ",
              sameAs: [
                "https://instagram.com/isaacparadiseparfum",
                "https://facebook.com/isaacparadiseparfum",
                "https://www.tiktok.com/@isaachm191",
              ],
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    window.__isaacTrackingDocumentAdmin ??= isAdminPath(window.location.pathname);
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col lux-dark text-ivory">
            <AnnouncementBar />
            <Header />
            <main className="flex-1">
              <Outlet />
            </main>
            <Footer />
            <GooglePixel />
            <GoogleTagManager />
            <MetaPixel />
            <WhatsAppFloat />
            <WhatsAppClickTracker />

            <Toaster position="top-center" richColors />
          </div>
        </CartProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
