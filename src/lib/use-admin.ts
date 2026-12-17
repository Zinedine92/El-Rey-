import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AdminState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "not-admin"; session: Session }
  | { status: "admin"; session: Session };

export function useAdmin(): AdminState {
  const [state, setState] = useState<AdminState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    const resolve = async (session: Session | null) => {
      if (!session) {
        if (active) setState({ status: "anonymous" });
        return;
      }
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);
      if (!active) return;
      if (error) {
        console.error("[useAdmin] role query error:", error);
        setState({ status: "not-admin", session });
        return;
      }
      const isAdmin = (data ?? []).some((r) => r.role === "admin");
      setState({ status: isAdmin ? "admin" : "not-admin", session });
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      // defer to avoid recursive calls inside the listener
      setTimeout(() => resolve(session), 0);
    });
    supabase.auth.getSession().then(({ data }) => resolve(data.session));

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}
