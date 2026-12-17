import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { WILAYAS } from "@/lib/wilayas";

const itemInput = z.object({
  product_id: z.string().uuid(),
  variant_id: z.string().uuid().nullable().optional(),
  quantity: z.number().int().min(1).max(99),
});

const createOrderInput = z.object({
  customer_name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^0[5-7][0-9]{8}$/),
  wilaya_code: z.string().min(1).max(5),
  commune: z.string().trim().min(1).max(120),
  address: z.string().trim().max(300).nullable().optional(),
  shipping_method: z.enum(["home", "desk"]),
  notes: z.string().trim().max(500).nullable().optional(),
  items: z.array(itemInput).min(1).max(50),
});

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => createOrderInput.parse(data))
  .handler(async ({ data }) => {
    const wilaya = WILAYAS.find((w) => w.code === data.wilaya_code);
    if (!wilaya) throw new Error("Invalid wilaya");
    const shipping_cost = data.shipping_method === "home" ? wilaya.home : wilaya.desk;

    // Fetch authoritative product info
    const ids = Array.from(new Set(data.items.map((i) => i.product_id)));
    const { data: products, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name_fr, price, size_ml, active, stock")
      .in("id", ids);
    if (prodErr) throw new Error(prodErr.message);
    if (!products || products.length !== ids.length) {
      throw new Error("One or more products not found");
    }
    const byId = new Map(products.map((p) => [p.id, p]));

    // Authoritative variant data (size prices/stock live in product_variants)
    const variantIds = Array.from(
      new Set(data.items.map((i) => i.variant_id).filter(Boolean) as string[]),
    );
    const variantById = new Map<string, any>();
    if (variantIds.length > 0) {
      const { data: variants, error: varErr } = await supabaseAdmin
        .from("product_variants")
        .select("id, product_id, size_ml, label, price, stock, active")
        .in("id", variantIds);
      if (varErr) throw new Error(varErr.message);
      if (!variants || variants.length !== variantIds.length) {
        throw new Error("One or more sizes not found");
      }
      for (const v of variants) variantById.set(v.id, v);
    }

    let subtotal = 0;
    const orderItemsRows = data.items.map((i) => {
      const p = byId.get(i.product_id)!;
      if (!p.active) throw new Error(`Product unavailable: ${p.name_fr}`);

      const v = i.variant_id ? variantById.get(i.variant_id) : null;
      if (i.variant_id && !v) throw new Error("Invalid size selected");
      if (v) {
        if (v.product_id !== p.id) throw new Error("Size does not belong to product");
        if (!v.active) throw new Error(`Size unavailable for ${p.name_fr}`);
        if ((v.stock ?? 0) < i.quantity) {
          throw new Error(
            `Insufficient stock for ${p.name_fr} ${v.size_ml}ml (available: ${v.stock ?? 0})`,
          );
        }
      } else if ((p.stock ?? 0) < i.quantity) {
        throw new Error(`Insufficient stock for ${p.name_fr} (available: ${p.stock ?? 0})`);
      }

      const unit_price = Number(v ? v.price : p.price);
      const line_total = unit_price * i.quantity;
      subtotal += line_total;
      const size_ml = v ? v.size_ml : p.size_ml;
      return {
        product_id: p.id,
        product_name: p.name_fr,
        variant_id: v ? v.id : null,
        variant_label: v ? v.label || `${v.size_ml}ml` : null,
        size_ml,
        unit_price,
        quantity: i.quantity,
        line_total,
      };
    });

    // Atomically reserve stock; roll back any successful decrements on failure.
    const reserved: {
      product_id: string;
      variant_id: string | null;
      variant_label: string | null;
      quantity: number;
      stock_after: number | null;
    }[] = [];
    const rollback = async () => {
      for (const r of reserved) {
        if (r.variant_id) {
          await supabaseAdmin.rpc("decrement_variant_stock", {
            _variant_id: r.variant_id,
            _qty: -r.quantity,
          });
        } else {
          await supabaseAdmin.rpc("decrement_product_stock", {
            _product_id: r.product_id,
            _qty: -r.quantity,
          });
        }
      }
    };
    for (const row of orderItemsRows) {
      const rpc = row.variant_id
        ? supabaseAdmin.rpc("decrement_variant_stock", {
            _variant_id: row.variant_id,
            _qty: row.quantity,
          })
        : supabaseAdmin.rpc("decrement_product_stock", {
            _product_id: row.product_id,
            _qty: row.quantity,
          });
      const { data: remaining, error: stockErr } = await rpc;
      if (stockErr) {
        await rollback();
        throw new Error(stockErr.message);
      }
      if ((remaining as number) < 0) {
        await rollback();
        throw new Error(`Insufficient stock for ${row.product_name}`);
      }
      reserved.push({
        product_id: row.product_id,
        variant_id: row.variant_id,
        variant_label: row.variant_label,
        quantity: row.quantity,
        stock_after: typeof remaining === "number" ? remaining : null,
      });
    }

    const total = subtotal + shipping_cost;

    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        customer_name: data.customer_name,
        phone: data.phone,
        wilaya_code: wilaya.code,
        wilaya_name: wilaya.name_fr,
        commune: data.commune,
        address: data.address || null,
        shipping_method: data.shipping_method,
        shipping_cost,
        subtotal,
        total,
        notes: data.notes || null,
      })
      .select("id, order_number")
      .single();
    if (orderErr || !order) {
      await rollback();
      throw new Error(orderErr?.message ?? "Order failed");
    }

    const { error: itemsErr } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemsRows.map((r) => ({ ...r, order_id: order.id })));
    if (itemsErr) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      await rollback();
      throw new Error(itemsErr.message);
    }

    // Inventory movement log (deductions tied to this order)
    await supabaseAdmin.from("inventory_movements").insert(
      reserved.map((r) => ({
        product_id: r.product_id,
        product_name: byId.get(r.product_id)?.name_fr ?? "—",
        variant_id: r.variant_id,
        variant_label: r.variant_label,
        order_id: order.id,
        order_number: order.order_number,
        change: -r.quantity,
        reason: "order_placed",
        stock_after: r.stock_after,
      })),
    );

    return { id: order.id, order_number: order.order_number };
  });
