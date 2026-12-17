import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Copy,
  Check,
  Plug,
  RefreshCw,
  MessageSquare,
  Sparkles,
  Terminal,
  Globe,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/connect")({
  head: () => ({
    meta: [
      { title: "Connecter un assistant IA — ISAAC PARADISE DE PARFUM" },
      {
        name: "description",
        content:
          "Connectez ChatGPT, Claude ou un autre assistant IA au catalogue ISAAC PARADISE DE PARFUM : copiez l'URL du serveur MCP et suivez les étapes.",
      },
      { property: "og:title", content: "Connecter un assistant IA — ISAAC PARADISE DE PARFUM" },
      {
        property: "og:description",
        content:
          "Connectez ChatGPT, Claude ou un autre assistant IA au catalogue ISAAC PARADISE DE PARFUM en quelques clics.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ConnectPage,
});

const APP_NAME = "ISAAC PARADISE DE PARFUM";
const APP_SLUG = "isaac-paradise-parfum";

/**
 * SSR-safe: `window` does not exist during server rendering, which previously
 * made this route fall back to client-only rendering. Use the public domain as
 * the server-side origin and refine it in the browser.
 */
const PUBLIC_ORIGIN = "https://isaacparfum.com";

function useMcpUrl() {
  // Render the public URL on the server AND on the first client render so
  // hydration matches, then switch to the real origin after hydration.
  const [url, setUrl] = useState(() => new URL("/mcp", PUBLIC_ORIGIN).toString());
  useEffect(() => {
    setUrl(new URL("/mcp", window.location.origin).toString());
  }, []);
  return url;
}

function CopyRow({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copié !");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Impossible de copier");
    }
  };
  return (
    <div className="flex items-stretch gap-2 flex-wrap" dir="ltr">
      <code className="flex-1 min-w-0 bg-black/40 border border-gold/20 px-4 py-3 text-xs md:text-sm text-gold-soft break-all">
        {label && <span className="sr-only">{label}</span>}
        {text}
      </code>
      <button
        type="button"
        onClick={doCopy}
        className="shrink-0 inline-flex items-center gap-2 border border-gold/30 px-4 text-[11px] uppercase tracking-widest hover:border-gold hover:text-gold transition"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {copied ? "Copié" : "Copier"}
      </button>
    </div>
  );
}

function StepList({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className="space-y-2.5 text-sm text-ivory/75 leading-relaxed list-none">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="shrink-0 size-6 grid place-items-center border border-gold/30 text-gold text-[11px] font-bold">
            {i + 1}
          </span>
          <span className="pt-0.5">{s}</span>
        </li>
      ))}
    </ol>
  );
}

function ClientCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border border-gold/15 bg-white/[0.02] p-6 md:p-8 space-y-4">
      <h2 className="font-serif text-xl text-ivory flex items-center gap-3">
        <Icon className="size-5 text-gold" /> {title}
      </h2>
      {children}
    </section>
  );
}

function ConnectPage() {
  const mcpUrl = useMcpUrl();
  const claudeCodeCmd = `claude mcp add --scope user --transport http ${APP_SLUG} '${mcpUrl.replace(/'/g, "'\\''")}'`;
  const claudeDeepLink = `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=${encodeURIComponent(APP_NAME)}&connectorUrl=${encodeURIComponent(mcpUrl)}`;

  return (
    <div className="lux-dark text-ivory px-6 md:px-8 py-16">
      <div className="max-w-3xl mx-auto space-y-12">
        <header className="space-y-4">
          <p className="text-[11px] uppercase tracking-[0.4em] text-gold-soft flex items-center gap-2">
            <Plug className="size-3.5" /> Agent Connection
          </p>
          <h1 className="font-serif text-3xl md:text-4xl text-ivory">
            Connectez un assistant IA à {APP_NAME}
          </h1>
          <p className="text-ivory/70 leading-relaxed max-w-2xl">
            ChatGPT, Claude ou un autre assistant peut consulter le catalogue de la boutique et,
            pour les comptes admin, gérer les commandes. Copiez l'adresse du serveur ci-dessous,
            puis suivez les étapes de votre assistant.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-[10px] uppercase tracking-widest text-gold-soft">
            Adresse du serveur MCP
          </h2>
          <CopyRow text={mcpUrl} label="MCP server URL" />
          <p className="text-xs text-ivory/50">
            À la première connexion, il vous sera demandé de vous connecter avec votre compte de la
            boutique et d'approuver l'accès.
          </p>
        </section>

        <div className="space-y-6">
          <ClientCard icon={MessageSquare} title="ChatGPT">
            <StepList
              steps={[
                <>
                  Ouvrez{" "}
                  <a
                    href="https://chatgpt.com/#settings/Connectors/Advanced"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold underline underline-offset-4"
                  >
                    les réglages Connectors (Advanced)
                  </a>{" "}
                  et activez le <strong>Developer mode</strong>. Si l'option est absente, demandez à
                  un administrateur ChatGPT de l'activer.
                </>,
                <>
                  Ouvrez{" "}
                  <a
                    href="https://chatgpt.com/plugins#settings/Connectors?create-connector=true&redirectAfter=%2Fplugins"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold underline underline-offset-4"
                  >
                    la création d'un nouveau connecteur
                  </a>
                  .
                </>,
                <>
                  Collez <strong>{APP_NAME}</strong> comme nom et l'adresse du serveur copiée
                  ci-dessus comme URL.
                </>,
                <>
                  Vérifiez les détails, cochez « I understand and want to continue » (ChatGPT
                  affiche cet avertissement pour chaque serveur personnalisé), puis cliquez sur{" "}
                  <strong>Create</strong>.
                </>,
                <>
                  Activez le connecteur depuis la barre de message, puis demandez à ChatGPT
                  d'utiliser {APP_NAME}.
                </>,
              ]}
            />
          </ClientCard>

          <ClientCard icon={Sparkles} title="Claude">
            <StepList
              steps={[
                <>
                  Ouvrez{" "}
                  <a
                    href={claudeDeepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold underline underline-offset-4"
                  >
                    la fenêtre d'ajout de connecteur Claude
                  </a>{" "}
                  — le nom et l'URL sont déjà pré-remplis.
                </>,
                <>
                  Vérifiez les détails et cliquez sur <strong>Add</strong>.
                </>,
                <>
                  Si la fenêtre pré-remplie ne s'ouvre pas : ouvrez la page Connectors de Claude,
                  choisissez « Add custom connector », nommez-le et collez l'adresse du serveur.
                </>,
                <>
                  Activez le connecteur depuis la barre de message, puis demandez à Claude
                  d'utiliser {APP_NAME}.
                </>,
              ]}
            />
          </ClientCard>

          <ClientCard icon={Terminal} title="Claude Code">
            <StepList steps={[<>Exécutez cette commande dans un terminal :</>]} />
            <div className="-mt-2">
              <CopyRow text={claudeCodeCmd} label="Claude Code install command" />
            </div>
            <StepList
              steps={[
                <>
                  Lancez Claude Code et tapez <code className="text-gold-soft">/mcp</code> pour
                  confirmer que la boutique est connectée. Une connexion à votre compte vous sera
                  demandée si nécessaire.
                </>,
                <>Demandez à Claude Code d'utiliser la boutique.</>,
              ]}
            />
          </ClientCard>

          <ClientCard icon={Globe} title="Autres assistants MCP">
            <StepList
              steps={[
                <>Ouvrez les réglages des serveurs MCP ou connecteurs de votre assistant.</>,
                <>Créez une connexion « remote MCP server ».</>,
                <>Nommez la connexion et collez l'adresse du serveur.</>,
                <>Terminez les éventuelles étapes de connexion ou d'autorisation.</>,
                <>Activez la connexion, puis demandez à l'assistant d'utiliser la boutique.</>,
              ]}
            />
          </ClientCard>
        </div>

        <section className="border border-gold/15 bg-white/[0.02] p-6 md:p-8 space-y-6">
          <h2 className="font-serif text-xl text-ivory flex items-center gap-3">
            <RefreshCw className="size-5 text-gold" /> Après une mise à jour de la boutique
          </h2>
          <p className="text-sm text-ivory/70">
            Un assistant connecté garde en mémoire l'ancienne liste d'outils. Après une mise à jour
            du site, rafraîchissez la connexion :
          </p>
          <div className="space-y-4 text-sm text-ivory/75">
            <div>
              <p className="text-gold-soft text-[11px] uppercase tracking-widest mb-1.5">ChatGPT</p>
              <p>
                Ouvrez la page Plugins, sélectionnez {APP_NAME}, descendez jusqu'à « Information »
                et cliquez sur « Refresh ». ChatGPT ne permet pas de modifier l'URL d'un connecteur
                existant : si elle a changé, supprimez le connecteur et refaites les étapes de
                connexion ci-dessus.
              </p>
            </div>
            <div>
              <p className="text-gold-soft text-[11px] uppercase tracking-widest mb-1.5">Claude</p>
              <p>
                Ouvrez la page Connectors, sélectionnez ce connecteur et rafraîchissez ses outils.
                Claude ne permet pas de modifier l'URL d'un connecteur existant : si elle a changé,
                supprimez-le et refaites les étapes de connexion.
              </p>
            </div>
            <div>
              <p className="text-gold-soft text-[11px] uppercase tracking-widest mb-1.5">
                Claude Code
              </p>
              <p>
                Démarrez une nouvelle session — les derniers outils se chargent à la connexion. Si
                l'URL a changé, exécutez{" "}
                <code className="text-gold-soft">claude mcp remove {APP_SLUG}</code>, puis relancez
                la commande d'installation ci-dessus.
              </p>
            </div>
            <div>
              <p className="text-gold-soft text-[11px] uppercase tracking-widest mb-1.5">
                Autres assistants
              </p>
              <p>
                Ouvrez les réglages MCP de l'assistant, sélectionnez la connexion et rafraîchissez
                la liste d'outils (ou reconnectez le serveur). Si l'URL a changé, collez la nouvelle
                adresse ci-dessus.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
