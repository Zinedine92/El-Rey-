import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_orders",
  title: "List orders",
  description:
    "List cash-on-delivery orders (admin access required), optionally filtered by status. Includes customer contact details.",
  inputSchema: {
    status: z
      .string()
      .trim()
      .optional()
      .describe("Filter by order status, e.g. new, confirmed, shipped, delivered, cancelled."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Max rows to return. Defaults to 20."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, phone, wilaya_name, commune, address, shipping_method, shipping_cost, subtotal, total, status, synced_to_sheets, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(limit ?? 20);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data || data.length === 0) {
      return {
        content: [
          { type: "text", text: "No orders visible for this account (admin access is required)." },
        ],
        structuredContent: { orders: [] },
      };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { orders: data },
    };
  },
});
