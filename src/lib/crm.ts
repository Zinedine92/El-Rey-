import { STORE } from "@/config/store";
// CRM helpers — pure logic, no data access. Admin-only surfaces consume these.
import { BRAND } from "@/lib/brand";

export type CustomerRow = {
  id: string;
  phone: string;
  phone_normalized: string;
  name: string | null;
  wilaya_code: string | null;
  wilaya_name: string | null;
  commune: string | null;
  address: string | null;
  first_order_at: string | null;
  last_order_at: string | null;
  orders_count: number;
  delivered_count: number;
  cancelled_count: number;
  total_spent: number | string;
  delivered_spent: number | string;
  tags: string[];
  last_contact_at: string | null;
  created_at: string;
};

export type CrmSettings = {
  vip_min_orders: number;
  vip_min_spent: number;
  returning_min_orders: number;
  active_days: number;
  at_risk_days: number;
  inactive_days: number;
};

export const DEFAULT_CRM_SETTINGS: CrmSettings = {
  vip_min_orders: 3,
  vip_min_spent: 30000,
  returning_min_orders: 2,
  active_days: 60,
  at_risk_days: 90,
  inactive_days: 180,
};

export const CUSTOMER_STATUSES = [
  "New",
  "Active",
  "Returning",
  "VIP",
  "At Risk",
  "Inactive",
] as const;
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];

export const STATUS_STYLES: Record<CustomerStatus, string> = {
  New: "bg-blue-100 text-blue-800",
  Active: "bg-emerald-100 text-emerald-800",
  Returning: "bg-teal-100 text-teal-800",
  VIP: "bg-amber-100 text-amber-900",
  "At Risk": "bg-orange-100 text-orange-800",
  Inactive: "bg-neutral-200 text-neutral-700",
};

/** Normalize an Algerian phone number to local 0XXXXXXXXX form. Never invents digits. */
export function normalizeDzPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/[^0-9]/g, "");
  if (!d) return null;
  if (d.startsWith("00213")) d = d.slice(5);
  else if (d.startsWith("213") && d.length >= 12) d = d.slice(3);
  if (d.length === 9 && /^[234567]/.test(d)) d = "0" + d;
  return d;
}

export function daysSince(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.floor(ms / 86_400_000);
}

export function num(v: number | string | null | undefined): number {
  const n = typeof v === "string" ? Number(v) : (v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

/** Deterministic lifecycle status derived from real order data + editable thresholds. */
export function customerStatus(c: CustomerRow, s: CrmSettings): CustomerStatus {
  const orders = c.orders_count ?? 0;
  const spent = num(c.total_spent);
  const since = daysSince(c.last_order_at);

  if (orders === 0) return "New";
  if (orders >= s.vip_min_orders || spent >= s.vip_min_spent) {
    if (since !== null && since > s.inactive_days) return "Inactive";
    if (since !== null && since > s.at_risk_days) return "At Risk";
    return "VIP";
  }
  if (since !== null && since > s.inactive_days) return "Inactive";
  if (since !== null && since > s.at_risk_days) return "At Risk";
  if (orders >= s.returning_min_orders) return "Returning";
  if (since !== null && since <= s.active_days) return "Active";
  return "Active";
}

/** Suggested (non-destructive) tags computed from actual data — no invented attributes. */
export function suggestedTags(c: CustomerRow, s: CrmSettings): string[] {
  const t: string[] = [];
  const spent = num(c.total_spent);
  if (c.orders_count >= s.vip_min_orders || spent >= s.vip_min_spent) t.push("VIP");
  if (c.orders_count >= 2) t.push("Repeat Buyer");
  if (c.orders_count > 0 && spent / c.orders_count >= s.vip_min_spent / 2) t.push("High Value");
  if (c.cancelled_count > 0 && c.cancelled_count >= c.delivered_count) t.push("Risky Delivery");
  return t;
}

export function avgOrderValue(c: CustomerRow): number {
  const paying = c.orders_count - c.cancelled_count;
  if (paying <= 0) return 0;
  return num(c.total_spent) / paying;
}

export function completionRate(c: CustomerRow): number | null {
  if (!c.orders_count) return null;
  return (c.delivered_count / c.orders_count) * 100;
}

export function cancellationRate(c: CustomerRow): number | null {
  if (!c.orders_count) return null;
  return (c.cancelled_count / c.orders_count) * 100;
}

export const dzd = (v: number | string | null | undefined) =>
  `${Math.round(num(v)).toLocaleString("en-US")} DZD`;

export const shown = (v: string | null | undefined) => (v && v.trim() ? v : "Not provided");

// ---------------- Segments ----------------

export type SegmentCriteria = {
  status?: CustomerStatus | "";
  wilaya_code?: string;
  min_orders?: number | null;
  max_orders?: number | null;
  min_spent?: number | null;
  max_spent?: number | null;
  last_order_days_gte?: number | null;
  last_order_days_lte?: number | null;
  search?: string;
};

export const EMPTY_CRITERIA: SegmentCriteria = {
  status: "",
  wilaya_code: "",
  min_orders: null,
  max_orders: null,
  min_spent: null,
  max_spent: null,
  last_order_days_gte: null,
  last_order_days_lte: null,
  search: "",
};

export const PRESET_SEGMENTS: { name: string; criteria: SegmentCriteria }[] = [
  { name: "New Customers", criteria: { ...EMPTY_CRITERIA, status: "New" } },
  { name: "Repeat Customers", criteria: { ...EMPTY_CRITERIA, min_orders: 2 } },
  { name: "One-time Buyers", criteria: { ...EMPTY_CRITERIA, min_orders: 1, max_orders: 1 } },
  { name: "VIP", criteria: { ...EMPTY_CRITERIA, status: "VIP" } },
  { name: "At Risk", criteria: { ...EMPTY_CRITERIA, status: "At Risk" } },
  { name: "No purchase 30+ days", criteria: { ...EMPTY_CRITERIA, last_order_days_gte: 30 } },
  { name: "No purchase 60+ days", criteria: { ...EMPTY_CRITERIA, last_order_days_gte: 60 } },
  {
    name: "No purchase 90+ days (Win-back)",
    criteria: { ...EMPTY_CRITERIA, last_order_days_gte: 90 },
  },
];

export function matchesCriteria(c: CustomerRow, crit: SegmentCriteria, s: CrmSettings): boolean {
  if (crit.status && customerStatus(c, s) !== crit.status) return false;
  if (crit.wilaya_code && c.wilaya_code !== crit.wilaya_code) return false;
  if (crit.min_orders != null && c.orders_count < crit.min_orders) return false;
  if (crit.max_orders != null && c.orders_count > crit.max_orders) return false;
  const spent = num(c.total_spent);
  if (crit.min_spent != null && spent < crit.min_spent) return false;
  if (crit.max_spent != null && spent > crit.max_spent) return false;
  const since = daysSince(c.last_order_at);
  if (crit.last_order_days_gte != null && (since === null || since < crit.last_order_days_gte))
    return false;
  if (crit.last_order_days_lte != null && (since === null || since > crit.last_order_days_lte))
    return false;
  if (crit.search && crit.search.trim()) {
    const q = crit.search.trim().toLowerCase();
    const nq = normalizeDzPhone(q);
    const hay =
      `${c.name ?? ""} ${c.phone} ${c.phone_normalized} ${c.commune ?? ""} ${c.wilaya_name ?? ""}`.toLowerCase();
    if (!hay.includes(q) && !(nq && c.phone_normalized.includes(nq))) return false;
  }
  return true;
}

export function criteriaSummary(crit: SegmentCriteria): string {
  const parts: string[] = [];
  if (crit.status) parts.push(`status = ${crit.status}`);
  if (crit.wilaya_code) parts.push(`wilaya = ${crit.wilaya_code}`);
  if (crit.min_orders != null) parts.push(`orders >= ${crit.min_orders}`);
  if (crit.max_orders != null) parts.push(`orders <= ${crit.max_orders}`);
  if (crit.min_spent != null) parts.push(`spent >= ${crit.min_spent} DZD`);
  if (crit.max_spent != null) parts.push(`spent <= ${crit.max_spent} DZD`);
  if (crit.last_order_days_gte != null)
    parts.push(`last order >= ${crit.last_order_days_gte} days ago`);
  if (crit.last_order_days_lte != null)
    parts.push(`last order <= ${crit.last_order_days_lte} days ago`);
  if (crit.search?.trim()) parts.push(`search "${crit.search.trim()}"`);
  return parts.length ? parts.join(" AND ") : "all customers";
}

/** CSV of non-sensitive CRM fields only. */
export function customersToCsv(rows: CustomerRow[], s: CrmSettings): string {
  const head = [
    "name",
    "phone",
    "wilaya",
    "commune",
    "status",
    "orders",
    "delivered",
    "cancelled",
    "total_spent_dzd",
    "avg_order_value_dzd",
    "first_order",
    "last_order",
  ];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((c) =>
    [
      c.name ?? "",
      c.phone_normalized,
      c.wilaya_name ?? "",
      c.commune ?? "",
      customerStatus(c, s),
      c.orders_count,
      c.delivered_count,
      c.cancelled_count,
      Math.round(num(c.total_spent)),
      Math.round(avgOrderValue(c)),
      c.first_order_at ? c.first_order_at.slice(0, 10) : "",
      c.last_order_at ? c.last_order_at.slice(0, 10) : "",
    ]
      .map(esc)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** wa.me link to the CUSTOMER's number, sent from the store number identity. */
export function customerWaLink(phoneNormalized: string, message: string): string | null {
  const d = normalizeDzPhone(phoneNormalized);
  if (!d) return null;
  const intl = d.startsWith("0") ? `213${d.slice(1)}` : d;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export const STORE_WHATSAPP = BRAND.whatsappNumber;

export function defaultWaMessage(name: string | null): string {
  const who = name && name.trim() ? name.trim() : "";
  return `مرحبا ${who}، معك ${STORE.name}. كيف يمكننا مساعدتك؟`.replace("  ", " ");
}
