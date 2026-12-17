import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Layers } from "lucide-react";
import { useCrmSettings, useCustomers } from "@/lib/use-crm";
import { PRESET_SEGMENTS, criteriaSummary, dzd, matchesCriteria, num } from "@/lib/crm";

export const Route = createFileRoute("/admin/segments")({
  component: SegmentsPage,
});

function SegmentsPage() {
  const { data: settings } = useCrmSettings();
  const { data: customers, isLoading } = useCustomers();

  const cards = useMemo(() => {
    if (!customers || !settings) return [];
    return PRESET_SEGMENTS.map((seg) => {
      const rows = customers.filter((c) => matchesCriteria(c, seg.criteria, settings));
      return {
        name: seg.name,
        summary: criteriaSummary(seg.criteria),
        count: rows.length,
        spent: rows.reduce((s, c) => s + num(c.total_spent), 0),
      };
    });
  }, [customers, settings]);

  return (
    <div className="space-y-6" dir="ltr">
      <header className="flex items-center gap-3">
        <Layers className="w-5 h-5 text-gold" />
        <h1 className="font-serif text-2xl">Segments</h1>
      </header>

      {isLoading ? (
        <p className="text-sm text-obsidian/60">Loading…</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <Link
              key={c.name}
              to="/admin/customers"
              search={{ segment: c.name }}
              className="bg-white border border-obsidian/10 p-5 hover:border-gold-ink transition group"
            >
              <h2 className="font-serif text-lg group-hover:text-gold-ink">{c.name}</h2>
              <p className="text-xs text-obsidian/50 mt-1">{c.summary}</p>
              <div className="flex items-end justify-between mt-4">
                <span className="font-serif text-3xl">{c.count}</span>
                <span className="text-xs text-obsidian/60">{dzd(c.spent)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
