import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function assertCallerIsAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin only");
}

const listInput = z.object({
  order_number: z.string().trim().max(40).optional().nullable(),
  product_id: z.string().uuid().optional().nullable(),
  direction: z.enum(["all", "out", "in"]).default("all"),
  limit: z.number().int().min(1).max(500).default(200),
});

export const listInventoryMovements = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => listInput.parse(input ?? {}))
  .handler(async ({ data, context }) => {
    await assertCallerIsAdmin(context.userId);
    let q = supabaseAdmin
      .from("inventory_movements")
      .select(
        "id, product_id, product_name, order_id, order_number, change, reason, note, stock_after, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (data.order_number) {
      const safe = data.order_number.replace(/[%,()*]/g, "");
      if (safe) q = q.ilike("order_number", `%${safe}%`);
    }
    if (data.product_id) q = q.eq("product_id", data.product_id);
    if (data.direction === "out") q = q.lt("change", 0);
    if (data.direction === "in") q = q.gt("change", 0);

    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const restockInput = z.object({
  order_id: z.string().uuid(),
  reason: z.enum(["order_cancelled", "customer_return", "manual_adjustment"]),
  note: z.string().trim().max(300).optional().nullable(),
});

/** Return an order's items back to stock and log each movement. */
export const restockOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => restockInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertCallerIsAdmin(context.userId);

    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .select("id, order_number")
      .eq("id", data.order_id)
      .maybeSingle();
    if (orderErr) throw new Error(orderErr.message);
    if (!order) throw new Error("Order not found");

    // Guard: do not return the same order twice.
    const { data: existing, error: exErr } = await supabaseAdmin
      .from("inventory_movements")
      .select("id")
      .eq("order_id", order.id)
      .gt("change", 0)
      .limit(1);
    if (exErr) throw new Error(exErr.message);
    if (existing && existing.length > 0) {
      throw new Error("Stock for this order was already returned");
    }

    const { data: items, error: itemsErr } = await supabaseAdmin
      .from("order_items")
      .select("product_id, product_name, quantity")
      .eq("order_id", order.id);
    if (itemsErr) throw new Error(itemsErr.message);
    if (!items || items.length === 0) throw new Error("Order has no items");

    let restored = 0;
    for (const it of items) {
      if (!it.product_id) continue;
      const { data: remaining, error: rpcErr } = await supabaseAdmin.rpc(
        "decrement_product_stock",
        { _product_id: it.product_id, _qty: -it.quantity },
      );
      if (rpcErr) throw new Error(rpcErr.message);
      restored += it.quantity;
      await supabaseAdmin.from("inventory_movements").insert({
        product_id: it.product_id,
        product_name: it.product_name,
        order_id: order.id,
        order_number: order.order_number,
        change: it.quantity,
        reason: data.reason,
        note: data.note || null,
        stock_after: typeof remaining === "number" ? remaining : null,
      });
    }

    return { ok: true, restored };
  });
