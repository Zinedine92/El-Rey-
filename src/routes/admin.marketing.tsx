import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Pencil, Copy, Megaphone, Plus, Trash2, ListChecks } from "lucide-react";
import {
  AUDIENCE_GENDERS,
  AUDIENCE_TYPES,
  CONFIDENCE_LABEL,
  LONGEVITY,
  MOTIVATIONS,
  OBJECTION_PRESETS,
  OCCASIONS,
  PRICE_POSITIONING,
  PROJECTION,
  SCENT_FAMILIES,
  SEASONS,
  TRUST_PRESETS,
  emptyMarketing,
  loadWorkLists,
  saveWorkLists,
  marketingBrief,
  matchesMarketing,
  type AdAngle,
  type MarketingFilters,
  type ProductMarketing,
  type WorkList,
} from "@/lib/marketing";

export const Route = createFileRoute("/admin/marketing")({
  component: AdminMarketing,
});

const inp =
  "w-full border border-obsidian/20 px-3 py-2 text-sm bg-white text-obsidian placeholder:text-obsidian/40 focus:outline-none focus:border-gold-ink";

type ProductRow = {
  id: string;
  name_fr: string;
  name_ar: string;
  slug: string;
  brand: string | null;
  images: string[] | null;
};

function AdminMarketing() {
  const [filters, setFilters] = useState<MarketingFilters>({});
  const [editing, setEditing] = useState<{ product: ProductRow; data: ProductMarketing } | null>(
    null,
  );
  const [workLists, setWorkLists] = useState<WorkList[]>([]);
  const [listName, setListName] = useState("");

  useEffect(() => setWorkLists(loadWorkLists()), []);

  const { data: products } = useQuery({
    queryKey: ["admin-products-lite"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name_fr,name_ar,slug,brand,images")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProductRow[];
    },
  });

  const { data: marketing, isLoading } = useQuery({
    queryKey: ["product-marketing"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_marketing").select("*");
      if (error) throw error;
      return (data ?? []) as unknown as ProductMarketing[];
    },
  });

  const byProduct = useMemo(() => {
    const map = new Map<string, ProductMarketing>();
    (marketing ?? []).forEach((m) => map.set(m.product_id, m));
    return map;
  }, [marketing]);

  const rows = useMemo(() => {
    const q = (filters.q ?? "").trim().toLowerCase();
    return (products ?? []).filter((p) => {
      if (q && ![p.name_fr, p.name_ar, p.brand ?? "", p.slug].join(" ").toLowerCase().includes(q))
        return false;
      return matchesMarketing(byProduct.get(p.id), filters);
    });
  }, [products, byProduct, filters]);

  const saveCurrentAsList = () => {
    const name = listName.trim();
    if (!name) return toast.error("أدخل اسمًا لقائمة العمل");
    if (rows.length === 0) return toast.error("لا توجد نتائج للحفظ");
    const next: WorkList[] = [
      {
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        filters,
        productIds: rows.map((p) => p.id),
      },
      ...workLists,
    ];
    setWorkLists(next);
    saveWorkLists(next);
    setListName("");
    toast.success(`تم حفظ «${name}» (${rows.length} منتج)`);
  };

  const set = <K extends keyof MarketingFilters>(k: K, v: MarketingFilters[K]) =>
    setFilters((s) => ({ ...s, [k]: v || undefined }));

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="font-serif text-2xl flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-gold-ink" /> Marketing data
        </h1>
        <span className="text-xs text-obsidian/60">
          {rows.length} / {products?.length ?? 0} produits
        </span>
      </div>
      <p className="text-xs text-obsidian/60 mb-6">
        بيانات تسويقية منظمة لكل منتج (جمهور، دوافع، فوائد، اعتراضات، زوايا إعلانية…) — تُستعمل
        لاحقًا لتوليد إعلانات Meta/TikTok ونسخ صفحات المنتجات. اترك أي معلومة غير مؤكدة فارغة.
      </p>

      <div className="bg-white border border-obsidian/10 p-4 mb-6 grid gap-3 md:grid-cols-4">
        <input
          className={inp}
          placeholder="بحث بالاسم / العلامة"
          value={filters.q ?? ""}
          onChange={(e) => set("q", e.target.value)}
        />
        <Select
          value={filters.hasData ?? ""}
          onChange={(v) => set("hasData", v as MarketingFilters["hasData"])}
          label="البيانات"
          options={[
            ["with", "لديها بيانات"],
            ["without", "بدون بيانات"],
          ]}
        />
        <Select
          value={filters.audience_gender ?? ""}
          onChange={(v) => set("audience_gender", v)}
          label="جنس الجمهور"
          options={AUDIENCE_GENDERS.map((v) => [v, v])}
        />
        <Select
          value={filters.audience_type ?? ""}
          onChange={(v) => set("audience_type", v)}
          label="نوع الزبون"
          options={AUDIENCE_TYPES.map((v) => [v, v])}
        />
        <Select
          value={filters.occasion ?? ""}
          onChange={(v) => set("occasion", v)}
          label="المناسبة"
          options={OCCASIONS.map((v) => [v, v])}
        />
        <Select
          value={filters.season ?? ""}
          onChange={(v) => set("season", v)}
          label="الموسم"
          options={SEASONS.map((v) => [v, v])}
        />
        <Select
          value={filters.scent_family ?? ""}
          onChange={(v) => set("scent_family", v)}
          label="العائلة العطرية"
          options={SCENT_FAMILIES.map((v) => [v, v])}
        />
        <Select
          value={filters.price_positioning ?? ""}
          onChange={(v) => set("price_positioning", v)}
          label="موقع السعر"
          options={PRICE_POSITIONING.map((v) => [v, v])}
        />
        <Select
          value={filters.longevity ?? ""}
          onChange={(v) => set("longevity", v)}
          label="الثبات"
          options={LONGEVITY.map((v) => [v, v])}
        />
        <Select
          value={filters.projection ?? ""}
          onChange={(v) => set("projection", v)}
          label="الفوحان"
          options={PROJECTION.map((v) => [v, v])}
        />
        <Select
          value={filters.confidence ?? ""}
          onChange={(v) => set("confidence", v)}
          label="موثوقية البيانات"
          options={(Object.keys(CONFIDENCE_LABEL) as ProductMarketing["data_confidence"][]).map(
            (v) => [v, CONFIDENCE_LABEL[v]],
          )}
        />
        <button
          type="button"
          onClick={() => setFilters({})}
          className="px-4 py-2 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold self-end"
        >
          Reset
        </button>
      </div>

      <div className="bg-white border border-obsidian/10 p-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <ListChecks className="w-4 h-4 text-gold-ink" />
          <span className="text-sm font-medium">قوائم العمل</span>
          <input
            className={`${inp} max-w-[220px]`}
            placeholder="اسم قائمة العمل"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
          />
          <button
            type="button"
            onClick={saveCurrentAsList}
            className="px-4 py-2 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold"
          >
            حفظ النتائج ({rows.length})
          </button>
        </div>
        {workLists.length === 0 ? (
          <p className="text-xs text-obsidian/50 mt-3">
            لا توجد قوائم محفوظة بعد — فلتر المنتجات ثم احفظ النتيجة كقائمة عمل.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-obsidian/10">
            {workLists.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="font-medium">{l.name}</span>
                <span className="text-xs text-obsidian/60">
                  {l.productIds.length} منتج · {new Date(l.createdAt).toLocaleDateString("fr-DZ")}
                </span>
                <span className="flex-1" />
                <button
                  type="button"
                  className="px-3 py-1 text-xs border border-obsidian/20 hover:border-gold"
                  onClick={() => setFilters(l.filters)}
                >
                  تطبيق الفلاتر
                </button>
                <button
                  type="button"
                  className="px-3 py-1 text-xs border border-obsidian/20 hover:border-gold"
                  onClick={() => {
                    const names = l.productIds
                      .map((id) => (products ?? []).find((p) => p.id === id))
                      .filter(Boolean)
                      .map((p) => `${p!.name_fr} — ${p!.slug}`)
                      .join("\n");
                    navigator.clipboard.writeText(names);
                    toast.success("تم نسخ قائمة المنتجات");
                  }}
                >
                  نسخ
                </button>
                <button
                  type="button"
                  className="p-1 text-obsidian/60 hover:text-red-600"
                  aria-label="Delete work list"
                  onClick={() => {
                    const next = workLists.filter((x) => x.id !== l.id);
                    setWorkLists(next);
                    saveWorkLists(next);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isLoading && <p className="text-sm text-obsidian/60">Loading…</p>}

      <div className="bg-white border border-obsidian/10 divide-y divide-obsidian/10">
        {rows.map((p) => {
          const m = byProduct.get(p.id);
          return (
            <div key={p.id} className="grid grid-cols-12 items-center gap-3 px-4 py-3 text-sm">
              <div className="col-span-1">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt="" className="w-12 h-12 object-cover" />
                ) : (
                  <div className="w-12 h-12 bg-sand" />
                )}
              </div>
              <div className="col-span-4">
                <div className="font-medium">{p.name_fr}</div>
                <div className="text-xs text-obsidian/70">
                  {p.brand ?? "—"} · {p.slug}
                </div>
              </div>
              <div className="col-span-5 flex flex-wrap gap-1">
                {m ? (
                  <>
                    {m.audience_gender && <Chip>{m.audience_gender}</Chip>}
                    {m.scent_family.slice(0, 2).map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                    {m.season.slice(0, 2).map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                    {m.price_positioning && <Chip>{m.price_positioning}</Chip>}
                    <Chip tone={m.data_confidence === "verified" ? "ok" : "warn"}>
                      {CONFIDENCE_LABEL[m.data_confidence]}
                    </Chip>
                    <Chip>{m.ad_angles.length} زاوية</Chip>
                  </>
                ) : (
                  <span className="text-xs text-obsidian/50">لا توجد بيانات تسويقية بعد</span>
                )}
              </div>
              <div className="col-span-2 flex justify-end gap-1">
                {m && (
                  <button
                    className="p-2 text-obsidian/70 hover:text-gold-ink"
                    title="نسخ الملخص التسويقي"
                    aria-label="Copy marketing brief"
                    onClick={() => {
                      navigator.clipboard.writeText(marketingBrief(p.name_fr, m));
                      toast.success("تم نسخ الملخص التسويقي");
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                )}
                <button
                  className="p-2 text-obsidian/70 hover:text-gold-ink"
                  aria-label="Edit marketing data"
                  onClick={() => setEditing({ product: p, data: m ?? emptyMarketing(p.id) })}
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
        {!isLoading && rows.length === 0 && (
          <p className="px-4 py-6 text-sm text-obsidian/60">لا توجد نتائج بهذه الفلاتر.</p>
        )}
      </div>

      {editing && (
        <MarketingEditor
          productName={editing.product.name_fr}
          initial={editing.data}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "ok" | "warn" }) {
  const cls =
    tone === "ok"
      ? "bg-emerald-100 text-emerald-800"
      : tone === "warn"
        ? "bg-amber-100 text-amber-900"
        : "bg-sand text-obsidian/80";
  return <span className={`px-2 py-0.5 text-[11px] ${cls}`}>{children}</span>;
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <select
      className={inp}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
    >
      <option value="">{label} — الكل</option>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}

function MarketingEditor({
  productName,
  initial,
  onClose,
}: {
  productName: string;
  initial: ProductMarketing;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [m, setM] = useState<ProductMarketing>(initial);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ProductMarketing>(k: K, v: ProductMarketing[K]) =>
    setM((s) => ({ ...s, [k]: v }));
  const toggle = (k: keyof ProductMarketing, v: string) =>
    setM((s) => {
      const arr = (s[k] as string[]) ?? [];
      return {
        ...s,
        [k]: arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v],
      } as ProductMarketing;
    });
  const csv = (arr: string[]) => arr.join(", ");
  const parseCsv = (v: string) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const setAngle = (i: number, patch: Partial<AdAngle>) =>
    setM((s) => ({
      ...s,
      ad_angles: s.ad_angles.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    }));

  const save = async () => {
    setSaving(true);
    try {
      const payload = {
        product_id: m.product_id,
        audience_age_min: m.audience_age_min,
        audience_age_max: m.audience_age_max,
        audience_gender: m.audience_gender,
        audience_type: m.audience_type,
        customer_problem: m.customer_problem,
        purchase_motivation: m.purchase_motivation,
        key_benefits: m.key_benefits,
        desired_result: m.desired_result,
        objections: m.objections,
        trust_points: m.trust_points,
        ad_angles: m.ad_angles as unknown as never,
        hooks: m.hooks,
        keywords: m.keywords,
        marketing_tags: m.marketing_tags,
        occasions: m.occasions,
        season: m.season,
        scent_family: m.scent_family,
        longevity: m.longevity,
        projection: m.projection,
        price_positioning: m.price_positioning,
        competitors: m.competitors,
        data_confidence: m.data_confidence,
        notes: m.notes,
      };
      const { error } = await supabase
        .from("product_marketing")
        .upsert(payload, { onConflict: "product_id" });
      if (error) throw error;
      toast.success("تم حفظ البيانات التسويقية");
      qc.invalidateQueries({ queryKey: ["product-marketing"] });
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-obsidian/60 z-50 grid place-items-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl my-8 max-h-[90vh] overflow-y-auto" dir="rtl">
        <div className="flex items-center justify-between border-b border-obsidian/10 px-6 py-4 sticky top-0 bg-white">
          <h2 className="font-serif text-xl">بيانات تسويقية — {productName}</h2>
          <button
            onClick={onClose}
            className="p-2 text-obsidian/70 hover:text-gold-ink"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <p className="text-[11px] text-obsidian/60">
            لا تخمّن أي معلومة عن العطر: إذا كانت غير معروفة اتركها فارغة، واضبط «موثوقية البيانات»
            بالأسفل.
          </p>

          <div className="grid grid-cols-4 gap-3">
            <Field label="العمر من">
              <input
                type="number"
                className={inp}
                value={m.audience_age_min ?? ""}
                onChange={(e) =>
                  set("audience_age_min", e.target.value ? Number(e.target.value) : null)
                }
              />
            </Field>
            <Field label="العمر إلى">
              <input
                type="number"
                className={inp}
                value={m.audience_age_max ?? ""}
                onChange={(e) =>
                  set("audience_age_max", e.target.value ? Number(e.target.value) : null)
                }
              />
            </Field>
            <Field label="جنس الجمهور">
              <select
                className={inp}
                value={m.audience_gender ?? ""}
                onChange={(e) => set("audience_gender", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {AUDIENCE_GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="موقع السعر">
              <select
                className={inp}
                value={m.price_positioning ?? ""}
                onChange={(e) => set("price_positioning", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {PRICE_POSITIONING.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="نوع الزبون">
            <Toggles
              values={AUDIENCE_TYPES}
              selected={m.audience_type}
              onToggle={(v) => toggle("audience_type", v)}
            />
          </Field>

          <Field label="مشكلة / حاجة الزبون">
            <textarea
              rows={2}
              className={inp}
              value={m.customer_problem ?? ""}
              onChange={(e) => set("customer_problem", e.target.value || null)}
            />
          </Field>

          <Field label="دوافع الشراء">
            <Toggles
              values={MOTIVATIONS}
              selected={m.purchase_motivation}
              onToggle={(v) => toggle("purchase_motivation", v)}
            />
          </Field>

          <Field label="الفوائد الأساسية (افصل بفاصلة)">
            <input
              className={inp}
              value={csv(m.key_benefits)}
              onChange={(e) => set("key_benefits", parseCsv(e.target.value))}
            />
          </Field>

          <Field label="النتيجة المرجوة">
            <textarea
              rows={2}
              className={inp}
              value={m.desired_result ?? ""}
              onChange={(e) => set("desired_result", e.target.value || null)}
            />
          </Field>

          <Field label="الاعتراضات / المخاوف">
            <Toggles
              values={OBJECTION_PRESETS}
              selected={m.objections}
              onToggle={(v) => toggle("objections", v)}
            />
            <input
              className={`${inp} mt-2`}
              placeholder="اعتراضات إضافية (افصل بفاصلة)"
              value={csv(m.objections.filter((o) => !OBJECTION_PRESETS.includes(o as never)))}
              onChange={(e) =>
                set("objections", [
                  ...m.objections.filter((o) => OBJECTION_PRESETS.includes(o as never)),
                  ...parseCsv(e.target.value),
                ])
              }
            />
          </Field>

          <Field label="نقاط الثقة">
            <Toggles
              values={TRUST_PRESETS}
              selected={m.trust_points}
              onToggle={(v) => toggle("trust_points", v)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Hooks (افصل بفاصلة)">
              <input
                className={inp}
                value={csv(m.hooks)}
                onChange={(e) => set("hooks", parseCsv(e.target.value))}
              />
            </Field>
            <Field label="Keywords (افصل بفاصلة)">
              <input
                className={inp}
                value={csv(m.keywords)}
                onChange={(e) => set("keywords", parseCsv(e.target.value))}
              />
            </Field>
          </div>

          <Field label="Tags تسويقية (افصل بفاصلة)">
            <input
              className={inp}
              value={csv(m.marketing_tags)}
              onChange={(e) => set("marketing_tags", parseCsv(e.target.value))}
            />
          </Field>

          <Field label="المناسبات">
            <Toggles
              values={OCCASIONS}
              selected={m.occasions}
              onToggle={(v) => toggle("occasions", v)}
            />
          </Field>
          <Field label="الموسم">
            <Toggles values={SEASONS} selected={m.season} onToggle={(v) => toggle("season", v)} />
          </Field>
          <Field label="العائلة العطرية (فقط إذا كانت مؤكدة)">
            <Toggles
              values={SCENT_FAMILIES}
              selected={m.scent_family}
              onToggle={(v) => toggle("scent_family", v)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="الثبات (Longevity)">
              <select
                className={inp}
                value={m.longevity ?? ""}
                onChange={(e) => set("longevity", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {LONGEVITY.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="الفوحان (Projection)">
              <select
                className={inp}
                value={m.projection ?? ""}
                onChange={(e) => set("projection", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {PROJECTION.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="بدائل / منافسون (فقط إذا كانت المعلومة مؤكدة)">
            <input
              className={inp}
              value={csv(m.competitors)}
              onChange={(e) => set("competitors", parseCsv(e.target.value))}
            />
          </Field>

          <div className="border border-obsidian/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-widest">
                الزوايا الإعلانية (3–5 مقترحة)
              </div>
              <button
                type="button"
                onClick={() =>
                  set("ad_angles", [
                    ...m.ad_angles,
                    { title: "", angle: "", hook: "", audience: "", channel: "both" },
                  ])
                }
                className="flex items-center gap-1 px-3 py-1.5 text-[11px] uppercase tracking-widest border border-obsidian/20 hover:border-gold"
              >
                <Plus className="w-3 h-3" /> إضافة زاوية
              </button>
            </div>
            {m.ad_angles.length === 0 && (
              <p className="text-[11px] text-obsidian/60">لا توجد زوايا بعد.</p>
            )}
            {m.ad_angles.map((a, i) => (
              <div key={i} className="border border-obsidian/10 p-3 space-y-2 bg-sand/40">
                <div className="flex items-center gap-2">
                  <input
                    className={inp}
                    placeholder="عنوان الزاوية"
                    value={a.title}
                    onChange={(e) => setAngle(i, { title: e.target.value })}
                  />
                  <select
                    className={inp}
                    value={a.channel ?? "both"}
                    onChange={(e) => setAngle(i, { channel: e.target.value })}
                  >
                    <option value="both">Meta + TikTok</option>
                    <option value="meta">Meta</option>
                    <option value="tiktok">TikTok</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "ad_angles",
                        m.ad_angles.filter((_, j) => j !== i),
                      )
                    }
                    className="p-2 hover:text-red-600"
                    aria-label="Remove angle"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  className={inp}
                  placeholder="وصف الزاوية"
                  value={a.angle}
                  onChange={(e) => setAngle(i, { angle: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className={inp}
                    placeholder="Hook"
                    value={a.hook ?? ""}
                    onChange={(e) => setAngle(i, { hook: e.target.value })}
                  />
                  <input
                    className={inp}
                    placeholder="الجمهور المستهدف"
                    value={a.audience ?? ""}
                    onChange={(e) => setAngle(i, { audience: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="موثوقية البيانات">
              <select
                className={inp}
                value={m.data_confidence}
                onChange={(e) =>
                  set("data_confidence", e.target.value as ProductMarketing["data_confidence"])
                }
              >
                {(Object.keys(CONFIDENCE_LABEL) as ProductMarketing["data_confidence"][]).map(
                  (v) => (
                    <option key={v} value={v}>
                      {CONFIDENCE_LABEL[v]}
                    </option>
                  ),
                )}
              </select>
            </Field>
            <Field label="ملاحظات داخلية">
              <input
                className={inp}
                value={m.notes ?? ""}
                onChange={(e) => set("notes", e.target.value || null)}
              />
            </Field>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-obsidian/10 px-6 py-4 sticky bottom-0 bg-white">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(marketingBrief(productName, m));
              toast.success("تم نسخ الملخص");
            }}
            className="px-4 py-2 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold"
          >
            نسخ الملخص
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-6 py-2 text-xs uppercase tracking-widest bg-obsidian text-sand hover:bg-gold-soft hover:text-obsidian disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-obsidian/70 block mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

function Toggles({
  values,
  selected,
  onToggle,
}: {
  values: readonly string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 py-1">
      {values.map((v) => {
        const on = selected.includes(v);
        return (
          <button
            type="button"
            key={v}
            onClick={() => onToggle(v)}
            className={`px-2.5 py-1 text-[11px] border ${on ? "bg-obsidian text-white border-obsidian" : "border-obsidian/20 text-obsidian/70"}`}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}
