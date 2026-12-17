import { STORE } from "@/config/store";
import { createFileRoute } from "@tanstack/react-router";
import { useLang } from "@/lib/store";
import { tr } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: `À propos — ${STORE.name}` },
      {
        name: "description",
        content:
          `L'histoire d'${STORE.name} : une maison de parfums inspirée du Sahara, faite à Alger.`,
      },
      { property: "og:title", content: `À propos — ${STORE.name}` },
      {
        property: "og:description",
        content: "L'histoire de notre maison de parfums inspirée du Sahara.",
      },
      { property: "og:url", content: `${STORE.url}/about` },
    ],
    links: [{ rel: "canonical", href: `${STORE.url}/about` }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { lang } = useLang();
  return (
    <div className="max-w-3xl mx-auto px-6 py-20 md:py-28">
      <p className="text-gold text-[11px] uppercase tracking-[0.3em] mb-3 text-center">
        {STORE.name}
      </p>
      <h1 className="font-serif text-4xl md:text-5xl text-center mb-10">
        {tr("about_title", lang)}
      </h1>
      <p className="text-ivory/70 leading-loose text-lg text-center">{tr("about_body", lang)}</p>
    </div>
  );
}
