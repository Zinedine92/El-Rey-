import { STORE } from "@/config/store";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAdmin } from "@/lib/use-admin";

export const Route = createFileRoute("/admin/login")({
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const state = useAdmin();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Auto-redirect already-signed-in users
  useEffect(() => {
    if (state.status === "admin") {
      navigate({ to: "/admin" });
    } else if (state.status === "not-admin") {
      toast.error("Your account does not have admin access.");
      supabase.auth.signOut();
    }
  }, [state.status, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const redirectUrl = `${window.location.origin}/admin`;
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectUrl },
        });
        if (error) throw error;
        toast.success("Account created. You can sign in now.");
        setMode("login");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        // Verify admin role before sending them in
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id);
        const isAdmin = (roles ?? []).some((r) => r.role === "admin");

        if (!isAdmin) {
          await supabase.auth.signOut();
          toast.error("This account does not have admin access.");
          return;
        }

        toast.success("Welcome back");
        navigate({ to: "/admin" });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[70vh] grid place-items-center px-4 py-16 bg-sand text-obsidian"
      dir="ltr"
    >
      <form
        onSubmit={submit}
        className="w-full max-w-sm bg-white border border-obsidian/10 p-8 space-y-5"
      >
        <div className="text-center">
          <h1 className="font-serif text-2xl text-obsidian">Admin Access</h1>
          <p className="text-xs text-obsidian/60 mt-1 uppercase tracking-widest">
            {STORE.name}
          </p>
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm bg-white text-obsidian placeholder:text-obsidian/40 focus:outline-none focus:border-gold-ink"
          />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm bg-white text-obsidian placeholder:text-obsidian/40 focus:outline-none focus:border-gold-ink"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-obsidian text-sand py-3 text-xs uppercase tracking-widest hover:bg-gold hover:text-obsidian transition-colors disabled:opacity-50"
        >
          {loading ? "..." : mode === "login" ? "Sign In" : "Create Account"}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="w-full text-xs text-obsidian/70 hover:text-gold-ink underline"
        >
          {mode === "login"
            ? "First time? Create the admin account"
            : "Already have an account? Sign in"}
        </button>
        <Link
          to="/"
          className="block text-center text-[10px] uppercase tracking-widest text-obsidian/60 hover:text-gold-ink"
        >
          ← Back to store
        </Link>
      </form>
    </div>
  );
}
