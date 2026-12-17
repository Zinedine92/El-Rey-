import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { useCrmSettings, useCustomers } from "@/lib/use-crm";
import {
  CUSTOMER_STATUSES,
  STATUS_STYLES,
  avgOrderValue,
  customerStatus,
  customersToCsv,
  daysSince,
  downloadCsv,
  dzd,
  matchesCriteria,
  normalizeDzPhone,
  num,
  PRESET_SEGMENTS,
  type CustomerStatus,
} from "@/lib/crm";

type CustomersSearch = { segment?: string; status?: string; q?: string };

export const Route = createFileRoute("/admin/customers/")({
  validateSearch: (s: Record<string, unknown>): CustomersSearch => ({
    segment: typeof s.segment === "string" ? s.segment : undefined,
    status: typeof s.status === "string" ? s.status : undefined,
    q: typeof s.q === "string" ? s.q : undefined,
  }),
  component: CustomersPage,
});

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-obsidian/10 p-4">
      <div className="text-[10px] uppercase tracking-widest text-obsidian/50">{label}</div>
      <div className="font-serif text-xl mt-1">{value}</div>
    </div>
  );
}

function CustomersPage() {
  const search = useSearch({ from: "/admin/customers/" });
  const { data: settings } = useCrmSettings();
  const { data: customers, isLoading, error } = useCustomers();
  const [q, setQ] = useState(search.q ?? "");
  const [status, setStatus] = useState<CustomerStatus | "all">(
    (CUSTOMER_STATUSES as readonly string[]).includes(search.status ?? "")
      ? (search.status as CustomerStatus)
      : "all",
  );

  const preset = PRESET_SEGMENTS.find((p) => p.name === search.segment);

  const rows = useMemo(() => {
    if (!customers || !settings) return [];
    const nq = normalizeDzPhone(q);
    const term = q.trim().toLowerCase();
    return customers.filter((c) => {
      if (preset && !matchesCriteria(c, preset.criteria, settings)) return false;
      if (status !== "all" && customerStatus(c, settings) !== status) return false;
      if (!term) return true;
      const hay =
        `${c.name ?? ""} ${c.phone} ${c.phone_normalized} ${c.commune ?? ""} ${c.wilaya_name ?? ""}`.toLowerCase();
      return hay.includes(term) || (!!nq && c.phone_normalized.includes(nq));
    });
  }, [customers, settings, q, status, preset]);

  const totals = useMemo(() => {
    const spent = rows.reduce((s, c) => s + num(c.total_spent), 0);
    const orders = rows.reduce((s, c) => s + (c.orders_count - c.cancelled_count), 0);
    return { spent, aov: orders > 0 ? spent / orders : 0 };
  }, [rows]);

  const exportCsv = () => {
    if (!settings || !rows.length) return toast.error("Nothing to export");
    downloadCsv(
      `customers-${new Date().toISOString().slice(0, 10)}.csv`,
      customersToCsv(rows, settings),
    );
    toast.success(`Exported ${rows.length} customers`);
  };

  return (
    <div className="space-y-6" dir="ltr">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-gold" />
          <h1 className="font-serif text-2xl">Customers</h1>
          {preset && (
            <span className="text-xs uppercase tracking-widest bg-obsidian text-sand px-3 py-1">
              {preset.name}
            </span>
          )}
        </div>
        <button
          onClick={exportCsv}
          className="bg-obsidian text-sand px-4 py-2 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian transition flex items-center gap-2"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Customers" value={String(rows.length)} />
        <Stat label="Total spent" value={dzd(totals.spent)} />
        <Stat label="Avg order value" value={dzd(totals.aov)} />
        <Stat
          label="Active last 30d"
          value={String(rows.filter((c) => (daysSince(c.last_order_at) ?? 9999) <= 30).length)}
        />
      </div>

      <div className="bg-white border border-obsidian/10 p-4 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-obsidian/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, phone, commune…"
            className="w-full border border-obsidian/15 pl-9 pr-3 py-2 text-sm outline-none focus:border-gold-ink"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {(["all", ...CUSTOMER_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s as CustomerStatus | "all")}
              className={`px-3 py-1.5 text-[10px] uppercase tracking-widest border ${
                status === s
                  ? "bg-obsidian text-sand border-obsidian"
                  : "border-obsidian/15 text-obsidian/70 hover:border-gold-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{(error as Error).message}</p>}
      {isLoading ? (
        <p className="text-sm text-obsidian/60">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-obsidian/60">No customers match these filters.</p>
      ) : (
        <div className="bg-white border border-obsidian/10 overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-obsidian text-sand text-[10px] uppercase tracking-widest">
              <tr>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Location</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Orders</th>
                <th className="text-right px-4 py-3">Spent</th>
                <th className="text-right px-4 py-3">AOV</th>
                <th className="text-right px-4 py-3">Last activity</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const st = settings ? customerStatus(c, settings) : "New";
                const d = daysSince(c.last_order_at);
                return (
                  <tr key={c.id} className="border-t border-obsidian/10 hover:bg-sand/60">
                    <td className="px-4 py-3">
                      <Link
                        to="/admin/customers/$id"
                        params={{ id: c.id }}
                        className="font-medium hover:text-gold-ink"
                      >
                        {c.name?.trim() || "Unnamed"}
                      </Link>
                      <div className="text-xs text-obsidian/60 font-mono">{c.phone_normalized}</div>
                    </td>
                    <td className="px-4 py-3 text-obsidian/70">
                      {c.wilaya_name ?? "—"}
                      {c.commune ? ` · ${c.commune}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 text-[10px] uppercase tracking-widest ${STATUS_STYLES[st]}`}
                      >
                        {st}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{c.orders_count}</td>
                    <td className="px-4 py-3 text-right">{dzd(c.total_spent)}</td>
                    <td className="px-4 py-3 text-right">{dzd(avgOrderValue(c))}</td>
                    <td className="px-4 py-3 text-right text-obsidian/70">
                      {d === null ? "—" : d === 0 ? "Today" : `${d}d ago`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
