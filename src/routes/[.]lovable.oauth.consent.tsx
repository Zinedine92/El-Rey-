import { STORE } from "@/config/store";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type OAuthDetails = {
  client?: { name?: string | null } | null;
  redirect_url?: string | null;
  redirect_to?: string | null;
};

type OAuthApi = {
  getAuthorizationDetails: (
    id: string,
  ) => Promise<{ data: OAuthDetails | null; error: Error | null }>;
  approveAuthorization: (id: string) => Promise<{ data: OAuthDetails | null; error: Error | null }>;
  denyAuthorization: (id: string) => Promise<{ data: OAuthDetails | null; error: Error | null }>;
};

const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s.authorization_id === "string" ? s.authorization_id : "",
  }),
  component: Consent,
});

function Consent() {
  const { authorization_id } = Route.useSearch();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [details, setDetails] = useState<OAuthDetails | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  useEffect(() => {
    if (!signedIn || !authorization_id) return;
    let active = true;
    oauth()
      .getAuthorizationDetails(authorization_id)
      .then(({ data, error: err }) => {
        if (!active) return;
        if (err) {
          setError(err.message);
          return;
        }
        const immediate = data?.redirect_url ?? data?.redirect_to;
        if (immediate && !data?.client) {
          window.location.href = immediate;
          return;
        }
        setDetails(data);
      });
    return () => {
      active = false;
    };
  }, [signedIn, authorization_id]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSignedIn(true);
  };

  const decide = async (approve: boolean) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = approve
      ? await oauth().approveAuthorization(authorization_id)
      : await oauth().denyAuthorization(authorization_id);
    if (err) {
      setBusy(false);
      setError(err.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("No redirect returned by the authorization server.");
      return;
    }
    window.location.href = target;
  };

  const shell = (children: React.ReactNode) => (
    <main className="min-h-[70vh] grid place-items-center px-4 py-16" dir="ltr">
      <div className="w-full max-w-sm bg-white border border-obsidian/10 p-8 space-y-5">
        <div className="text-center">
          <h1 className="font-serif text-2xl text-obsidian">Connect an app</h1>
          <p className="text-xs text-obsidian/60 mt-1 uppercase tracking-widest">
            {STORE.name}
          </p>
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
        {children}
      </div>
    </main>
  );

  if (!authorization_id)
    return shell(<p className="text-sm text-obsidian/70">Missing authorization request.</p>);
  if (signedIn === null) return shell(<p className="text-sm text-obsidian/70">Loading…</p>);

  if (!signedIn) {
    return shell(
      <form onSubmit={signIn} className="space-y-4">
        <p className="text-sm text-obsidian/70">Sign in to approve this connection.</p>
        <div>
          <label className="text-xs uppercase tracking-widest">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm bg-transparent focus:outline-none focus:border-gold"
          />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm bg-transparent focus:outline-none focus:border-gold"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-obsidian text-sand py-3 text-xs uppercase tracking-widest hover:bg-gold hover:text-obsidian transition-colors disabled:opacity-50"
        >
          {busy ? "…" : "Sign In"}
        </button>
      </form>,
    );
  }

  return shell(
    <div className="space-y-5">
      <p className="text-sm text-obsidian/70">
        Allow <strong>{details?.client?.name ?? "this app"}</strong> to use {STORE.name}
        as you?
      </p>
      <div className="flex gap-3">
        <button
          disabled={busy}
          onClick={() => decide(true)}
          className="flex-1 bg-obsidian text-sand py-3 text-xs uppercase tracking-widest hover:bg-gold hover:text-obsidian transition-colors disabled:opacity-50"
        >
          Approve
        </button>
        <button
          disabled={busy}
          onClick={() => decide(false)}
          className="flex-1 border border-obsidian/20 py-3 text-xs uppercase tracking-widest hover:border-gold disabled:opacity-50"
        >
          Deny
        </button>
      </div>
    </div>,
  );
}
