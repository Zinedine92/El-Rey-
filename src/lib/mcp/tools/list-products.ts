import { STORE } from "@/config/store";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_products",
  title: "List products",
  description:
    `List perfumes in the ${STORE.name} catalog, optionally filtered by search text or gender.`,
  inputSchema: {
    search: z
      .string()
      .trim()
      .optional()
      .describe("Filter by product name (Arabic, French or English)."),
    gender: z
      .string()
      .trim()
      .optional()
      .describe("Filter by gender category, e.g. homme, femme, unisexe."),
    only_active: z
      .boolean()
      .optional()
      .describe("Only return products currently on sale. Defaults to true."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Max rows to return. Defaults to 25."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ search, gender, only_active, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("products")
      .select(
        "id, slug, name_ar, name_fr, name_en, brand, gender, price, compare_at_price, stock, size_ml, featured, active",
      )
      .order("created_at", { ascending: false })
      .limit(limit ?? 25);

    if (only_active !== false) query = query.eq("active", true);
    if (gender) query = query.eq("gender", gender);
    if (search) {
      // Reject PostgREST filter metacharacters instead of interpolating raw input.
      if (/[,().:*\\"']/.test(search)) {
        return {
          content: [
            {
              type: "text",
              text: "Invalid search text: characters , ( ) . : * \\ \" ' are not allowed.",
            },
          ],
          isError: true,
        };
      }
      const term = search.slice(0, 100);
      query = query.or(`name_ar.ilike.%${term}%,name_fr.ilike.%${term}%,name_en.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { products: data ?? [] },
    };
  },
});
