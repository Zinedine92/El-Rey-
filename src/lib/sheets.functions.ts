import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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

const SHEET_ID = "1_LtR2whOg68WmamqNHWeAOHHXezvwL11J-bGpMt3FKI";
const SHEET_NAME = "الورقة1";
const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";

type SheetRowData = {
  order_number: string;
  customer_name: string;
  phone: string;
  wilaya_code: string;
  wilaya_name: string;
  commune: string;
  address: string | null;
  shipping_method: string;
  shipping_cost: number;
  subtotal: number;
  total: number;
  notes: string | null;
  items: Array<{
    name: string;
    size_ml: number | null;
    quantity: number;
    unit_price: number;
  }>;
};

async function appendRow(data: SheetRowData) {
  const LOVABLE_API_KEY = process.env.LOVABLE_API_KEY;
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
  const GOOGLE_SHEETS_API_KEY = process.env.GOOGLE_SHEETS_API_KEY;
  if (!GOOGLE_SHEETS_API_KEY) throw new Error("GOOGLE_SHEETS_API_KEY is not configured");

  const itemsText = data.items
    .map((i) => `${i.name}${i.size_ml ? ` ${i.size_ml}ml` : ""} × ${i.quantity} (${i.unit_price})`)
    .join(" | ");

  const row = [
    data.order_number,
    new Date().toISOString(),
    data.customer_name,
    data.phone,
    `${data.wilaya_code} - ${data.wilaya_name}`,
    data.commune,
    data.address ?? "",
    data.shipping_method,
    itemsText,
    data.subtotal,
    data.shipping_cost,
    data.total,
    "new",
    data.notes ?? "",
  ];

  const range = `${encodeURIComponent(`'${SHEET_NAME}'`)}!A:N`;
  const url = `${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": GOOGLE_SHEETS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values: [row] }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Sheets append failed [${res.status}]: ${text}`);
  }
}

async function loadOrderForSheet(order_id: string): Promise<SheetRowData> {
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", order_id)
    .single();
  if (error || !order) throw new Error(error?.message ?? "Order not found");

  const { data: items, error: itemsError } = await supabaseAdmin
    .from("order_items")
    .select("*")
    .eq("order_id", order_id);
  if (itemsError) throw new Error(itemsError.message);

  return {
    order_number: order.order_number,
    customer_name: order.customer_name,
    phone: order.phone,
    wilaya_code: order.wilaya_code,
    wilaya_name: order.wilaya_name,
    commune: order.commune,
    address: order.address,
    shipping_method: order.shipping_method,
    shipping_cost: Number(order.shipping_cost),
    subtotal: Number(order.subtotal),
    total: Number(order.total),
    notes: order.notes,
    items: (items ?? []).map((i) => ({
      name: i.product_name,
      size_ml: i.size_ml,
      quantity: i.quantity,
      unit_price: Number(i.unit_price),
    })),
  };
}

async function syncOrder(order_id: string, opts: { skipIfSynced?: boolean } = {}) {
  if (opts.skipIfSynced) {
    const { data: existing } = await supabaseAdmin
      .from("orders")
      .select("synced_to_sheets")
      .eq("id", order_id)
      .maybeSingle();
    if (existing?.synced_to_sheets) {
      return { success: true as const, skipped: true as const };
    }
  }
  const payload = await loadOrderForSheet(order_id);
  try {
    await appendRow(payload);
    await supabaseAdmin
      .from("orders")
      .update({
        synced_to_sheets: true,
        sheets_synced_at: new Date().toISOString(),
        sheets_sync_error: null,
      })
      .eq("id", order_id);
    return { success: true as const };
  } catch (err: any) {
    const message = err?.message ?? String(err);
    await supabaseAdmin
      .from("orders")
      .update({
        synced_to_sheets: false,
        sheets_sync_error: message.slice(0, 500),
      })
      .eq("id", order_id);
    throw err;
  }
}

const orderIdSchema = z.object({ order_id: z.string().uuid() });

// Unauthenticated trigger: only needs an order_id. All data written to Sheets
// comes from the database — caller-supplied values are never trusted.
export const appendOrderToSheet = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => orderIdSchema.parse(data))
  .handler(async ({ data }) => syncOrder(data.order_id, { skipIfSynced: true }));

export const retrySheetSync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => orderIdSchema.parse(data))
  .handler(async ({ data, context }) => {
    await assertCallerIsAdmin(context.userId);
    return syncOrder(data.order_id);
  });
