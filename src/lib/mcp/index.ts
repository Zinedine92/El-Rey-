import { STORE } from "@/config/store";
import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listProducts from "./tools/list-products";
import getProduct from "./tools/get-product";
import listOrders from "./tools/list-orders";
import getOrder from "./tools/get-order";
import updateOrderStatus from "./tools/update-order-status";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: STORE.slug,
  title: STORE.name,
  version: "0.1.0",
  instructions:
    `Tools for the ${STORE.name} perfume store (Algeria, cash on delivery). Browse the catalog with \`list_products\` and \`get_product\`. Store admins can review orders with \`list_orders\` / \`get_order\` and move them along with \`update_order_status\`.`,
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listProducts, getProduct, listOrders, getOrder, updateOrderStatus],
});
