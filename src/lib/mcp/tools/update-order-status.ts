import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;

export default defineTool({
  name: "update_order_status",
  title: "Update order status",
  description: "Change the fulfilment status of an order by order number. Admin access required.",
  inputSchema: {
    order_number: z.string().trim().min(1).describe("Order number, e.g. ORD-1020."),
    status: z.enum(STATUSES).describe("New status for the order."),
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async ({ order_number, status }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("order_number", order_number)
      .select("id, order_number, status")
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) {
      return {
        content: [
          { type: "text", text: "Order not found or you do not have permission to update it." },
        ],
        isError: true,
      };
    }
    return {
      content: [{ type: "text", text: `${data.order_number} → ${data.status}` }],
      structuredContent: { order: data },
    };
  },
});
