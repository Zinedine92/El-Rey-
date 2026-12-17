import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowDownRight, ArrowUpRight, RefreshCw } from "lucide-react";
import { listInventoryMovements, restockOrder } from "@/lib/inventory.functions";

export const Route = createFileRoute("/admin/inventory")({
  component: InventoryLog,
});

type Movement = {
  id: string;
  product_id: string | null;
  product_name: string;
  order_id: string | null;
  order_number: string | null;
  change: number;
  reason: string;
  note: string | null;
  stock_after: number | null;
  created_at: string;
};

const REASON_LABELS: Record<string, string> = {
  order_placed: "Order placed (deduction)",
  order_cancelled: "Order cancelled (return)",
  customer_return: "Customer return",
  manual_adjustment: "Manual adjustment",
};

function InventoryLog() {
  const list = useServerFn(listInventoryMovements);
  const restock = useServerFn(restockOrder);
  const [rows, setRows] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [direction, setDirection] = useState<"all" | "out" | "in">("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [reason, setReason] = useState<"order_cancelled" | "customer_return" | "manual_adjustment">(
    "order_cancelled",
  );

  const load = async () => {
    setLoading(true);
    try {
      const data = await list({
        data: { direction, order_number: search || null, limit: 300 },
      });
      setRows(data as Movement[]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direction]);

  const totals = useMemo(() => {
    let out = 0;
    let back = 0;
    for (const r of rows) {
      if (r.change < 0) out += -r.change;
      else back += r.change;
    }
    return { out, back };
  }, [rows]);

  const doRestock = async () => {
    const num = orderNumber.trim();
    if (!num) return toast.error("Enter an order number");
    setBusy(true);
    try {
      const found = rows.find(
        (r) => r.order_number?.toLowerCase() === num.toLowerCase() && r.order_id,
      );
      if (!found?.order_id) {
        throw new Error("Order not found in the log — check the number");
      }
      const res = (await restock({
        data: { order_id: found.order_id, reason },
      })) as { restored: number };
      toast.success(`Returned ${res.restored} unit(s) to stock`);
      setOrderNumber("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Return failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-obsidian">Inventory log</h1>
          <p className="text-xs text-obsidian/60 mt-1">
            Every stock deduction and return, with order, date and reason.
          </p>
        </div>
        <div className="flex gap-3 text-xs">
          <div className="border border-obsidian/10 bg-white px-4 py-2">
            <span className="text-obsidian/50 uppercase tracking-widest">Out</span>
            <div className="font-serif text-lg text-red-600">-{totals.out}</div>
          </div>
          <div className="border border-obsidian/10 bg-white px-4 py-2">
            <span className="text-obsidian/50 uppercase tracking-widest">Returned</span>
            <div className="font-serif text-lg text-emerald-600">+{totals.back}</div>
          </div>
        </div>
      </div>

      <div className="border border-obsidian/10 bg-white p-4 flex flex-wrap items-center gap-3">
        {(["all", "out", "in"] as const).map((d) => (
          <button
            key={d}
            onClick={() => setDirection(d)}
            className={`px-3 py-1.5 text-xs uppercase tracking-widest border ${
              direction === d
                ? "bg-obsidian text-sand border-obsidian"
                : "border-obsidian/20 hover:border-gold-ink hover:text-gold-ink"
            }`}
          >
            {d === "all" ? "All" : d === "out" ? "Deductions" : "Returns"}
          </button>
        ))}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void load()}
          placeholder="Search order number…"
          className="border border-obsidian/20 px-3 py-1.5 text-sm flex-1 min-w-[200px]"
        />
        <button
          onClick={() => void load()}
          className="px-3 py-1.5 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold-ink hover:text-gold-ink flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="border border-obsidian/10 bg-white p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[10px] uppercase tracking-widest text-obsidian/50 mb-1">
            Return order stock
          </label>
          <input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="ORD-1020"
            className="border border-obsidian/20 px-3 py-1.5 text-sm"
          />
        </div>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as typeof reason)}
          className="border border-obsidian/20 px-3 py-1.5 text-sm"
        >
          <option value="order_cancelled">Order cancelled</option>
          <option value="customer_return">Customer return</option>
          <option value="manual_adjustment">Manual adjustment</option>
        </select>
        <button
          disabled={busy}
          onClick={() => void doRestock()}
          className="bg-obsidian text-sand px-5 py-2 text-xs uppercase tracking-widest disabled:opacity-50"
        >
          {busy ? "Working…" : "Return to stock"}
        </button>
      </div>

      <div className="border border-obsidian/10 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-sand text-[10px] uppercase tracking-widest text-obsidian/60">
            <tr>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Product</th>
              <th className="text-left px-4 py-3">Order</th>
              <th className="text-left px-4 py-3">Change</th>
              <th className="text-left px-4 py-3">Stock after</th>
              <th className="text-left px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-obsidian/50">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-obsidian/50">
                  No movements yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-t border-obsidian/10">
                  <td className="px-4 py-3 whitespace-nowrap text-obsidian/70">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">{r.product_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.order_number ?? "—"}</td>
                  <td
                    className={`px-4 py-3 font-medium ${
                      r.change < 0 ? "text-red-600" : "text-emerald-600"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {r.change < 0 ? (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      )}
                      {r.change > 0 ? `+${r.change}` : r.change}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.stock_after ?? "—"}</td>
                  <td className="px-4 py-3 text-obsidian/70">
                    {REASON_LABELS[r.reason] ?? r.reason}
                    {r.note ? ` — ${r.note}` : ""}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
