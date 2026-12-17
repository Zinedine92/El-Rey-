import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_product",
  title: "Get product",
  description:
    "Fetch one perfume with full details (descriptions, fragrance notes, images) by slug or id.",
  inputSchema: {
    slug: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Product slug, as used in /products/{slug}."),
    id: z.string().uuid().optional().describe("Product UUID."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug, id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    if (!slug && !id) {
      return { content: [{ type: "text", text: "Provide either slug or id." }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase.from("products").select("*").limit(1);
    query = id ? query.eq("id", id) : query.eq("slug", slug!);

    const { data, error } = await query.maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "Product not found." }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { product: data },
    };
  },
});
