import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { useCrmSettings, useCustomers } from "@/lib/use-crm";
import {
  CUSTOMER_STATUSES,
  STATUS_STYLES,
  customerStatus,
  daysSince,
  dzd,
  num,
  type CustomerStatus,
} from "@/lib/crm";

export const Route = createFileRoute("/admin/crm")({
  component: CrmDashboard,
});

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-white border border-obsidian/10 p-5">
      <div className="text-[10px] uppercase tracking-widest text-obsidian/50">{label}</div>
      <div className="font-serif text-2xl mt-1 text-obsidian">{value}</div>
      {hint && <div className="text-xs text-obsidian/50 mt-1">{hint}</div>}
    </div>
  );
}

function CrmDashboard() {
  const { data: settings } = useCrmSettings();
  const { data: customers, isLoading } = useCustomers();

  const s = useMemo(() => {
    if (!customers || !settings) return null;
    const counts = Object.fromEntries(CUSTOMER_STATUSES.map((k) => [k, 0])) as Record<
      CustomerStatus,
      number
    >;
    let spent = 0;
    let payingOrders = 0;
    let repeat = 0;
    let newLast30 = 0;
    for (const c of customers) {
      counts[customerStatus(c, settings)] += 1;
      spent += num(c.total_spent);
      payingOrders += c.orders_count - c.cancelled_count;
      if (c.orders_count >= 2) repeat += 1;
      const since = daysSince(c.first_order_at);
      if (since !== null && since <= 30) newLast30 += 1;
    }
    const total = customers.length;
    return {
      total,
      counts,
      spent,
      aov: payingOrders > 0 ? spent / payingOrders : 0,
      repeat,
      repeatRate: total ? (repeat / total) * 100 : 0,
      newLast30,
      ltv: total ? spent / total : 0,
    };
  }, [customers, settings]);

  const max = s ? Math.max(1, ...CUSTOMER_STATUSES.map((k) => s.counts[k])) : 1;

  return (
    <div className="space-y-6" dir="ltr">
      <header className="flex items-center gap-3">
        <BarChart3 className="w-5 h-5 text-gold" />
        <h1 className="font-serif text-2xl">CRM Dashboard</h1>
      </header>

      {isLoading || !s ? (
        <p className="text-sm text-obsidian/60">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Total customers" value={String(s.total)} />
            <Kpi label="New (30 days)" value={String(s.newLast30)} />
            <Kpi
              label="Repeat customers"
              value={String(s.repeat)}
              hint={`${s.repeatRate.toFixed(1)}% repeat rate`}
            />
            <Kpi label="VIP" value={String(s.counts.VIP)} />
            <Kpi label="Avg order value" value={dzd(s.aov)} />
            <Kpi label="Total customer value" value={dzd(s.spent)} />
            <Kpi label="Avg value per customer" value={dzd(s.ltv)} />
            <Kpi
              label="At risk + inactive"
              value={String(s.counts["At Risk"] + s.counts.Inactive)}
            />
          </div>

          <section className="bg-white border border-obsidian/10 p-5 space-y-3">
            <h2 className="text-xs uppercase tracking-widest text-obsidian/60">
              Lifecycle breakdown
            </h2>
            {CUSTOMER_STATUSES.map((k) => (
              <Link key={k} to="/admin/customers" search={{ status: k }} className="block group">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-24 shrink-0 text-[10px] uppercase tracking-widest px-2 py-1 text-center ${STATUS_STYLES[k]}`}
                  >
                    {k}
                  </span>
                  <div className="flex-1 h-3 bg-sand">
                    <div
                      className="h-3 bg-gold group-hover:bg-gold-ink transition-all"
                      style={{ width: `${(s.counts[k] / max) * 100}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-sm tabular-nums">{s.counts[k]}</span>
                </div>
              </Link>
            ))}
          </section>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/admin/customers"
              className="bg-obsidian text-sand px-5 py-3 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian"
            >
              Open customers
            </Link>
            <Link
              to="/admin/segments"
              className="border border-obsidian/20 px-5 py-3 text-xs uppercase tracking-widest hover:border-gold-ink"
            >
              Browse segments
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
