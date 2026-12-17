import { STORE } from "@/config/store";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { toast } from "sonner";
import { Trash2, UserPlus } from "lucide-react";
import { listAdmins, addAdminByEmail, removeAdmin } from "@/lib/admins.functions";
import { verifyAdmin } from "@/lib/auth.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/admins")({
  head: () => ({
    meta: [{ title: `Admins — ${STORE.name}` }, { name: "robots", content: "noindex" }],
  }),
  beforeLoad: async () => {
    // Hydrate the Supabase session first so the bearer token is attached
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/admin/login" });
    // Server-side admin verification (bypasses RLS, checks role authoritatively)
    try {
      await verifyAdmin();
    } catch {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminsPage,
});

function AdminsPage() {
  const list = useServerFn(listAdmins);
  const add = useServerFn(addAdminByEmail);
  const remove = useServerFn(removeAdmin);
  const qc = useQueryClient();
  const [email, setEmail] = React.useState("");

  const { data: admins, isLoading } = useQuery({
    queryKey: ["admins"],
    queryFn: () => list(),
  });

  const addMut = useMutation({
    mutationFn: (e: string) => add({ data: { email: e } }),
    onSuccess: () => {
      toast.success("Admin added");
      setEmail("");
      qc.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: (err: any) => toast.error(err?.message ?? "Failed to add admin"),
  });

  const removeMut = useMutation({
    mutationFn: (user_id: string) => remove({ data: { user_id } }),
    onSuccess: () => {
      toast.success("Admin removed");
      qc.invalidateQueries({ queryKey: ["admins"] });
    },
    onError: (err: any) => toast.error(err?.message ?? "Failed to remove admin"),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl text-obsidian">Admins</h1>
        <p className="text-sm text-obsidian/60 mt-1">
          Grant admin access to other registered users by email.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!email.trim()) return;
          addMut.mutate(email.trim());
        }}
        className="bg-white border border-obsidian/10 p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          className="flex-1 border border-obsidian/15 px-3 py-2 text-sm focus:border-gold outline-none"
        />
        <button
          type="submit"
          disabled={addMut.isPending}
          className="bg-obsidian text-sand px-5 py-2 text-xs uppercase tracking-widest hover:bg-gold hover:text-obsidian transition disabled:opacity-50 flex items-center gap-2 justify-center"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {addMut.isPending ? "Adding…" : "Add admin"}
        </button>
      </form>

      <div className="bg-white border border-obsidian/10">
        <div className="px-5 py-3 border-b border-obsidian/10 text-xs uppercase tracking-widest text-obsidian/60">
          Current admins
        </div>
        {isLoading ? (
          <div className="p-5 text-sm text-obsidian/60">Loading…</div>
        ) : !admins || admins.length === 0 ? (
          <div className="p-5 text-sm text-obsidian/60">No admins.</div>
        ) : (
          <ul className="divide-y divide-obsidian/10">
            {admins.map((a) => (
              <li key={a.id} className="px-5 py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm text-obsidian truncate">
                    {a.email ?? "(unknown email)"}
                  </div>
                  <div className="text-[11px] text-obsidian/50 font-mono truncate">{a.user_id}</div>
                </div>
                <button
                  onClick={() => {
                    if (confirm(`Remove admin access for ${a.email ?? a.user_id}?`)) {
                      removeMut.mutate(a.user_id);
                    }
                  }}
                  disabled={removeMut.isPending}
                  className="text-xs uppercase tracking-widest text-red-600 hover:text-red-800 flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
