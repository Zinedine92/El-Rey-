import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, GitMerge, MessageCircle, Plus, Tag, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { mergeCustomers } from "@/lib/crm.functions";
import { useCrmSettings } from "@/lib/use-crm";
import {
  STATUS_STYLES,
  avgOrderValue,
  cancellationRate,
  completionRate,
  customerStatus,
  customerWaLink,
  defaultWaMessage,
  dzd,
  shown,
  suggestedTags,
  type CustomerRow,
} from "@/lib/crm";

export const Route = createFileRoute("/admin/customers/$id")({
  component: CustomerProfile,
});

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-obsidian/10 p-4">
      <div className="text-[10px] uppercase tracking-widest text-obsidian/50">{label}</div>
      <div className="font-serif text-xl mt-1">{value}</div>
    </div>
  );
}

function CustomerProfile() {
  const { id } = useParams({ from: "/admin/customers/$id" });
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: settings } = useCrmSettings();
  const merge = useServerFn(mergeCustomers);
  const [note, setNote] = useState("");
  const [tag, setTag] = useState("");
  const [mergeSource, setMergeSource] = useState("");

  const { data: customer, isLoading } = useQuery({
    queryKey: ["crm-customer", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as CustomerRow | null;
    },
  });

  const { data: orders } = useQuery({
    queryKey: ["crm-customer-orders", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, total, created_at")
        .eq("customer_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: history } = useQuery({
    queryKey: ["crm-customer-history", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_status_history")
        .select("id, order_id, from_status, to_status, created_at")
        .eq("customer_id", id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: notes } = useQuery({
    queryKey: ["crm-customer-notes", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customer_notes")
        .select("*")
        .eq("customer_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) return <p className="text-sm text-obsidian/60">Loading…</p>;
  if (!customer) return <p className="text-sm text-obsidian/60">Customer not found.</p>;

  const st = settings ? customerStatus(customer, settings) : "New";
  const wa = customerWaLink(customer.phone_normalized, defaultWaMessage(customer.name));
  const orderNumberOf = (oid: string) =>
    (orders ?? []).find((o) => o.id === oid)?.order_number ?? oid.slice(0, 8);

  const addNote = async () => {
    const body = note.trim();
    if (!body) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("customer_notes")
      .insert({ customer_id: id, body, author_id: u.user?.id ?? null });
    if (error) return toast.error(error.message);
    setNote("");
    toast.success("Note added");
    qc.invalidateQueries({ queryKey: ["crm-customer-notes", id] });
  };

  const saveTags = async (tags: string[]) => {
    const { error } = await supabase.from("customers").update({ tags }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["crm-customer", id] });
    qc.invalidateQueries({ queryKey: ["crm-customers"] });
  };

  const addTag = async (t: string) => {
    const v = t.trim();
    if (!v || customer.tags.includes(v)) return;
    await saveTags([...customer.tags, v]);
    setTag("");
  };

  const doMerge = async () => {
    const src = mergeSource.trim();
    if (!src) return toast.error("Enter the duplicate customer ID");
    try {
      await merge({ data: { source_id: src, target_id: id } });
      toast.success("Customers merged — all orders kept");
      setMergeSource("");
      qc.invalidateQueries();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Merge failed");
    }
  };

  return (
    <div className="space-y-6" dir="ltr">
      <button
        onClick={() => navigate({ to: "/admin/customers" })}
        className="text-xs uppercase tracking-widest text-obsidian/60 hover:text-gold-ink flex items-center gap-2"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to customers
      </button>

      <header className="bg-obsidian text-sand p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl text-gold">
            {customer.name?.trim() || "Unnamed customer"}
          </h1>
          <p className="font-mono text-sm text-sand/80 mt-1">{customer.phone_normalized}</p>
          <p className="text-xs text-sand/60 mt-1">
            {shown(customer.wilaya_name)} · {shown(customer.commune)} · {shown(customer.address)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 text-[10px] uppercase tracking-widest ${STATUS_STYLES[st]}`}>
            {st}
          </span>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gold-soft text-obsidian px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:opacity-90"
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Orders" value={String(customer.orders_count)} />
        <Metric label="Total spent" value={dzd(customer.total_spent)} />
        <Metric label="Delivered" value={String(customer.delivered_count)} />
        <Metric label="Cancelled" value={String(customer.cancelled_count)} />
        <Metric label="Avg order value" value={dzd(avgOrderValue(customer))} />
        <Metric
          label="Completion rate"
          value={
            completionRate(customer) === null ? "—" : `${Math.round(completionRate(customer)!)}%`
          }
        />
        <Metric
          label="Cancellation rate"
          value={
            cancellationRate(customer) === null
              ? "—"
              : `${Math.round(cancellationRate(customer)!)}%`
          }
        />
        <Metric
          label="Last order"
          value={customer.last_order_at ? customer.last_order_at.slice(0, 10) : "—"}
        />
      </div>

      <section className="bg-white border border-obsidian/10 p-5 space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-obsidian/60 flex items-center gap-2">
          <Tag className="w-3.5 h-3.5" /> Tags
        </h2>
        <div className="flex flex-wrap gap-2">
          {customer.tags.length === 0 && (
            <span className="text-sm text-obsidian/50">No tags yet</span>
          )}
          {customer.tags.map((t) => (
            <span
              key={t}
              className="bg-sand border border-obsidian/15 px-3 py-1 text-xs flex items-center gap-2"
            >
              {t}
              <button
                onClick={() => saveTags(customer.tags.filter((x) => x !== t))}
                aria-label={`Remove tag ${t}`}
                className="text-obsidian/50 hover:text-red-600"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        {settings &&
          suggestedTags(customer, settings).filter((t) => !customer.tags.includes(t)).length >
            0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-obsidian/60">
              Suggested:
              {suggestedTags(customer, settings)
                .filter((t) => !customer.tags.includes(t))
                .map((t) => (
                  <button
                    key={t}
                    onClick={() => addTag(t)}
                    className="border border-dashed border-gold-ink px-2 py-1 hover:bg-sand"
                  >
                    + {t}
                  </button>
                ))}
            </div>
          )}
        <div className="flex gap-2">
          <input
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag(tag)}
            placeholder="Add a tag"
            className="flex-1 border border-obsidian/15 px-3 py-2 text-sm outline-none focus:border-gold-ink"
          />
          <button
            onClick={() => addTag(tag)}
            className="bg-obsidian text-sand px-4 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-obsidian/10 p-5 space-y-4">
          <h2 className="text-xs uppercase tracking-widest text-obsidian/60">Internal notes</h2>
          <div className="flex gap-2">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Add an internal note…"
              className="flex-1 border border-obsidian/15 px-3 py-2 text-sm outline-none focus:border-gold-ink"
            />
            <button
              onClick={addNote}
              className="bg-obsidian text-sand px-4 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian"
            >
              Save
            </button>
          </div>
          <ul className="space-y-3">
            {(notes ?? []).length === 0 && (
              <li className="text-sm text-obsidian/50">No notes yet.</li>
            )}
            {(notes ?? []).map((n: any) => (
              <li key={n.id} className="border-l-2 border-gold pl-3">
                <p className="text-sm whitespace-pre-wrap">{n.body}</p>
                <p className="text-[10px] uppercase tracking-widest text-obsidian/45 mt-1">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-obsidian/10 p-5 space-y-4">
          <h2 className="text-xs uppercase tracking-widest text-obsidian/60">Orders timeline</h2>
          <ul className="space-y-3">
            {(orders ?? []).length === 0 && (
              <li className="text-sm text-obsidian/50">No orders yet.</li>
            )}
            {(orders ?? []).map((o: any) => (
              <li key={o.id} className="border border-obsidian/10 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-mono">{o.order_number}</span>
                  <span>{dzd(o.total)}</span>
                </div>
                <div className="text-xs text-obsidian/60 mt-1">
                  {o.status} · {new Date(o.created_at).toLocaleDateString()}
                </div>
              </li>
            ))}
          </ul>
          <h3 className="text-xs uppercase tracking-widest text-obsidian/60 pt-2">
            Status changes
          </h3>
          <ul className="space-y-2">
            {(history ?? []).length === 0 && (
              <li className="text-sm text-obsidian/50">No history.</li>
            )}
            {(history ?? []).map((h: any) => (
              <li
                key={h.id}
                className="text-xs text-obsidian/70 border-l-2 border-obsidian/15 pl-3"
              >
                <span className="font-mono">{orderNumberOf(h.order_id)}</span>{" "}
                {h.from_status ? `${h.from_status} → ` : "created → "}
                <strong>{h.to_status}</strong> · {new Date(h.created_at).toLocaleString()}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="bg-white border border-obsidian/10 p-5 space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-obsidian/60 flex items-center gap-2">
          <GitMerge className="w-3.5 h-3.5" /> Merge a duplicate into this customer
        </h2>
        <p className="text-xs text-obsidian/60">
          All orders, notes and history from the duplicate are moved here. This customer ID:{" "}
          <span className="font-mono">{customer.id}</span>
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={mergeSource}
            onChange={(e) => setMergeSource(e.target.value)}
            placeholder="Duplicate customer ID (UUID)"
            className="flex-1 border border-obsidian/15 px-3 py-2 text-sm font-mono outline-none focus:border-gold-ink"
          />
          <button
            onClick={doMerge}
            className="bg-obsidian text-sand px-5 py-2 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian"
          >
            Merge
          </button>
        </div>
        <Link to="/admin/customers" className="text-xs text-gold-ink underline">
          Find the duplicate ID in the customers list
        </Link>
      </section>
    </div>
  );
}
