import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Save } from "lucide-react";
import { DEFAULT_SIZES, sortVariants } from "@/lib/variants";

type Draft = {
  id?: string;
  size_ml: number;
  label: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  sku: string;
  image: string;
  active: boolean;
  sort_order: number;
};

const inp = "w-full border border-obsidian/20 px-2 py-1.5 text-sm bg-white";

function emptyDraft(size = 0, order = 0): Draft {
  return {
    size_ml: size,
    label: "",
    price: 0,
    compare_at_price: null,
    stock: 0,
    sku: "",
    image: "",
    active: true,
    sort_order: order,
  };
}

/**
 * Per-size pricing / stock editor. A product with zero variants keeps its
 * original single price and stock — nothing is migrated automatically.
 */
export function VariantsEditor({ productId }: { productId?: string }) {
  const qc = useQueryClient();
  const [rows, setRows] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSize, setNewSize] = useState<number | "">("");

  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!productId) {
        setRows([]);
        setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from("product_variants" as any)
        .select("*")
        .eq("product_id", productId);
      if (cancel) return;
      if (error) toast.error(error.message);
      setRows(
        sortVariants(
          ((data as any[]) ?? []).map((v) => ({
            id: v.id,
            size_ml: Number(v.size_ml),
            label: v.label ?? "",
            price: Number(v.price),
            compare_at_price: v.compare_at_price == null ? null : Number(v.compare_at_price),
            stock: Number(v.stock ?? 0),
            sku: v.sku ?? "",
            image: v.image ?? "",
            active: !!v.active,
            sort_order: Number(v.sort_order ?? 0),
          })),
        ),
      );
      setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [productId]);

  if (!productId) {
    return (
      <div className="border border-dashed border-obsidian/20 p-4 text-xs text-obsidian/60">
        احفظ المنتج أولاً ثم أعد فتحه لإضافة الأحجام (10ml, 20ml, 30ml…).
      </div>
    );
  }

  const setRow = (i: number, patch: Partial<Draft>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const addSize = (size: number) => {
    if (!size || size <= 0) return;
    if (rows.some((r) => r.size_ml === size)) {
      toast.error(`الحجم ${size}ml موجود بالفعل`);
      return;
    }
    setRows((prev) => [...prev, emptyDraft(size, prev.length)]);
  };

  const removeRow = async (i: number) => {
    const row = rows[i];
    if (row.id) {
      if (!confirm(`حذف الحجم ${row.size_ml}ml؟`)) return;
      const { error } = await supabase
        .from("product_variants" as any)
        .delete()
        .eq("id", row.id);
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    setRows((prev) => prev.filter((_, j) => j !== i));
    qc.invalidateQueries({ queryKey: ["all-variants"] });
  };

  const save = async () => {
    if (rows.some((r) => !r.size_ml || r.size_ml <= 0)) {
      toast.error("كل حجم يحتاج قيمة ml صحيحة");
      return;
    }
    if (new Set(rows.map((r) => r.size_ml)).size !== rows.length) {
      toast.error("لا يمكن تكرار نفس الحجم");
      return;
    }
    setSaving(true);
    try {
      const payload = rows.map((r, i) => ({
        ...(r.id ? { id: r.id } : {}),
        product_id: productId,
        size_ml: Number(r.size_ml),
        label: r.label.trim() || null,
        price: Number(r.price),
        compare_at_price: r.compare_at_price ? Number(r.compare_at_price) : null,
        stock: Number(r.stock),
        sku: r.sku.trim() || null,
        image: r.image.trim() || null,
        active: r.active,
        sort_order: i,
      }));
      const { error } = await supabase
        .from("product_variants" as any)
        .upsert(payload as any, { onConflict: "id" });
      if (error) throw error;
      toast.success("تم حفظ الأحجام والأسعار");
      qc.invalidateQueries({ queryKey: ["all-variants"] });
      qc.invalidateQueries({ queryKey: ["product-variants", productId] });
      const { data } = await supabase
        .from("product_variants" as any)
        .select("id,size_ml")
        .eq("product_id", productId);
      const idBySize = new Map(((data as any[]) ?? []).map((v) => [Number(v.size_ml), v.id]));
      setRows((prev) => prev.map((r) => ({ ...r, id: r.id ?? idBySize.get(r.size_ml) })));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-obsidian/15 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="text-xs uppercase tracking-widest">الأحجام والأسعار / Sizes</div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-1.5 bg-obsidian text-white px-3 py-1.5 text-xs disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" /> {saving ? "…" : "حفظ الأحجام"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 items-center">
        {DEFAULT_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => addSize(s)}
            disabled={rows.some((r) => r.size_ml === s)}
            className="px-2.5 py-1 text-[11px] border border-obsidian/20 disabled:opacity-30"
          >
            + {s}ml
          </button>
        ))}
        <input
          type="number"
          placeholder="حجم آخر"
          value={newSize}
          onChange={(e) => setNewSize(e.target.value === "" ? "" : Number(e.target.value))}
          className="w-24 border border-obsidian/20 px-2 py-1 text-[11px]"
        />
        <button
          type="button"
          onClick={() => {
            if (newSize) {
              addSize(Number(newSize));
              setNewSize("");
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border border-obsidian/20"
        >
          <Plus className="w-3 h-3" /> إضافة
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-obsidian/50">…</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-obsidian/60">
          لا توجد أحجام — المنتج يستعمل السعر والمخزون العاديين أعلاه.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="hidden md:grid grid-cols-12 gap-2 text-[10px] uppercase tracking-widest text-obsidian/50">
            <div className="col-span-1">ml</div>
            <div className="col-span-2">Label</div>
            <div className="col-span-2">Price DZD</div>
            <div className="col-span-1">Stock</div>
            <div className="col-span-2">SKU</div>
            <div className="col-span-2">Image URL</div>
            <div className="col-span-1">Actif</div>
            <div className="col-span-1" />
          </div>
          {rows.map((r, i) => (
            <div
              key={r.id ?? `new-${i}`}
              className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center"
            >
              <input
                type="number"
                className={`${inp} col-span-1`}
                value={r.size_ml}
                onChange={(e) => setRow(i, { size_ml: Number(e.target.value) })}
              />
              <input
                className={`${inp} md:col-span-2`}
                placeholder="10 ml"
                value={r.label}
                onChange={(e) => setRow(i, { label: e.target.value })}
              />
              <input
                type="number"
                className={`${inp} md:col-span-2`}
                value={r.price}
                onChange={(e) => setRow(i, { price: Number(e.target.value) })}
              />
              <input
                type="number"
                className={`${inp} md:col-span-1`}
                value={r.stock}
                onChange={(e) => setRow(i, { stock: Number(e.target.value) })}
              />
              <input
                className={`${inp} md:col-span-2`}
                value={r.sku}
                onChange={(e) => setRow(i, { sku: e.target.value })}
              />
              <input
                className={`${inp} md:col-span-2`}
                value={r.image}
                onChange={(e) => setRow(i, { image: e.target.value })}
              />
              <label className="md:col-span-1 flex items-center gap-1 text-[11px]">
                <input
                  type="checkbox"
                  checked={r.active}
                  onChange={(e) => setRow(i, { active: e.target.checked })}
                />
                {r.active ? "متوفر" : "مخفي"}
              </label>
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="md:col-span-1 justify-self-end p-2 text-obsidian/60 hover:text-red-600"
                aria-label="Delete size"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
