import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { retrySheetSync } from "@/lib/sheets.functions";
import { toast } from "sonner";
import { CheckCircle2, XCircle, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/admin/")({
  component: AdminOrders,
});

const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
type Status = (typeof STATUSES)[number];

const STATUS_COLORS: Record<Status, string> = {
  new: "bg-blue-100 text-blue-800",
  confirmed: "bg-amber-100 text-amber-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

function AdminOrders() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Status | "all">("all");
  const [syncFilter, setSyncFilter] = useState<"all" | "synced" | "not_synced">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);
  const retryFn = useServerFn(retrySheetSync);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders", filter, syncFilter],
    queryFn: async () => {
      let q = supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (filter !== "all") q = q.eq("status", filter);
      if (syncFilter === "synced") q = q.eq("synced_to_sheets", true);
      if (syncFilter === "not_synced") q = q.eq("synced_to_sheets", false);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const { data: items } = useQuery({
    queryKey: ["admin-order-items", expanded],
    enabled: !!expanded,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", expanded!);
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = async (id: string, status: Status) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    }
  };

  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      await retryFn({ data: { order_id: id } });
      toast.success("Saved to Google Sheets");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Sync failed");
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    } finally {
      setRetrying(null);
    }
  };

  const syncedCount = orders?.filter((o: any) => o.synced_to_sheets).length ?? 0;
  const notSyncedCount = (orders?.length ?? 0) - syncedCount;

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h1 className="font-serif text-2xl">Orders</h1>
        <div className="flex items-center gap-2">
          <select
            value={syncFilter}
            onChange={(e) => setSyncFilter(e.target.value as any)}
            className="border border-obsidian/20 px-3 py-2 text-sm bg-white"
          >
            <option value="all">Sheets: all</option>
            <option value="synced">✓ Synced ({syncedCount})</option>
            <option value="not_synced">✗ Not synced ({notSyncedCount})</option>
          </select>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="border border-obsidian/20 px-3 py-2 text-sm bg-white"
          >
            <option value="all">Status: all ({orders?.length ?? 0})</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && <p className="text-sm text-obsidian/60">Loading…</p>}
      {orders && orders.length === 0 && <p className="text-sm text-obsidian/60">No orders.</p>}

      <div className="bg-white border border-obsidian/10 divide-y divide-obsidian/10">
        {orders?.map((o: any) => (
          <div key={o.id}>
            <div className="grid grid-cols-12 items-center gap-3 px-4 py-3 text-sm hover:bg-sand/40">
              <button
                onClick={() => setExpanded(expanded === o.id ? null : o.id)}
                className="col-span-10 grid grid-cols-10 items-center gap-3 text-left"
              >
                <span className="col-span-2 font-mono text-xs">{o.order_number}</span>
                <span className="col-span-2">
                  {o.customer_name}
                  <br />
                  <span className="text-xs text-obsidian/60">{o.phone}</span>
                </span>
                <span className="col-span-2 text-xs">
                  {o.wilaya_name}
                  <br />
                  <span className="text-obsidian/60">{o.commune}</span>
                </span>
                <span className="col-span-2 font-semibold">
                  {Number(o.total).toLocaleString()} DZD
                </span>
                <span className="col-span-1">
                  <span
                    className={`inline-block px-2 py-1 rounded text-[10px] uppercase tracking-widest ${STATUS_COLORS[o.status as Status]}`}
                  >
                    {o.status}
                  </span>
                </span>
                <span className="col-span-1 text-xs text-obsidian/60 text-right">
                  {new Date(o.created_at).toLocaleDateString()}
                </span>
              </button>
              <div className="col-span-2 flex items-center justify-end gap-2">
                {o.synced_to_sheets ? (
                  <span
                    className="inline-flex items-center gap-1 text-emerald-700 text-xs"
                    title={
                      o.sheets_synced_at
                        ? `Synced ${new Date(o.sheets_synced_at).toLocaleString()}`
                        : "Synced"
                    }
                  >
                    <CheckCircle2 className="w-4 h-4" /> Sheets
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 text-red-700 text-xs"
                    title={o.sheets_sync_error ?? "Not synced yet"}
                  >
                    <XCircle className="w-4 h-4" /> Sheets
                  </span>
                )}
                <button
                  onClick={() => handleRetry(o.id)}
                  disabled={retrying === o.id}
                  title={o.synced_to_sheets ? "Re-send to Sheets" : "Send to Sheets"}
                  className="p-1.5 border border-obsidian/20 hover:border-gold-ink hover:text-gold-ink disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${retrying === o.id ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {expanded === o.id && (
              <div className="bg-sand/30 px-6 py-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-obsidian/60">
                      Address
                    </div>
                    <div>{o.address ?? "—"}</div>
                    <div className="text-obsidian/60">
                      {o.commune}, {o.wilaya_name}
                    </div>
                    <div className="mt-2 text-xs">
                      Shipping: <strong>{o.shipping_method}</strong> ·{" "}
                      {Number(o.shipping_cost).toLocaleString()} DZD
                    </div>
                    {o.notes && <div className="mt-2 text-xs italic">Note: {o.notes}</div>}
                    {!o.synced_to_sheets && o.sheets_sync_error && (
                      <div className="mt-2 text-xs text-red-700 break-words">
                        Sheets error: {o.sheets_sync_error}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest text-obsidian/60 mb-1">
                      Items
                    </div>
                    {items?.map((it) => (
                      <div
                        key={it.id}
                        className="flex justify-between border-b border-obsidian/10 py-1"
                      >
                        <span>
                          {it.product_name} {it.size_ml ? `· ${it.size_ml}ml` : ""} × {it.quantity}
                        </span>
                        <span>{Number(it.line_total).toLocaleString()} DZD</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 font-semibold">
                      <span>Total</span>
                      <span>{Number(o.total).toLocaleString()} DZD</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateStatus(o.id, s)}
                      disabled={o.status === s}
                      className={`px-3 py-1.5 text-xs uppercase tracking-widest border ${o.status === s ? "bg-obsidian text-sand border-obsidian" : "border-obsidian/20 hover:border-gold-ink hover:text-gold-ink"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
