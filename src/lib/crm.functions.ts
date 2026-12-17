import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const mergeInput = z.object({
  source_id: z.string().uuid(),
  target_id: z.string().uuid(),
});

/** Manual, admin-only customer merge. Never runs automatically. */
export const mergeCustomers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => mergeInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    if (data.source_id === data.target_id) throw new Error("Cannot merge a customer into itself");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin
      .from("orders")
      .update({ customer_id: data.target_id })
      .eq("customer_id", data.source_id);
    await supabaseAdmin
      .from("customer_notes")
      .update({ customer_id: data.target_id })
      .eq("customer_id", data.source_id);
    await supabaseAdmin
      .from("order_status_history")
      .update({ customer_id: data.target_id })
      .eq("customer_id", data.source_id);

    const { data: pair } = await supabaseAdmin
      .from("customers")
      .select("id, tags")
      .in("id", [data.source_id, data.target_id]);
    const tags = Array.from(new Set((pair ?? []).flatMap((p: any) => p.tags ?? [])));
    await supabaseAdmin.from("customers").update({ tags }).eq("id", data.target_id);
    await supabaseAdmin.from("customers").delete().eq("id", data.source_id);
    await supabaseAdmin.rpc("recompute_customer_stats", { _customer_id: data.target_id });

    return { ok: true };
  });
