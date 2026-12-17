import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Pencil,
  X,
  ExternalLink,
  Copy,
  Search,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Clock3,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { SeoPreview } from "@/components/SeoPreview";
import { analyzeProductImage, type ProductAnalysis } from "@/lib/ai-product.functions";
import { CATALOG_TAGS, CONCENTRATIONS } from "@/lib/catalog";
import { VariantsEditor } from "@/components/VariantsEditor";

const LOW_STOCK = 5;

function slugify(v?: string | null) {
  return (v ?? "")
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const Route = createFileRoute("/admin/products")({
  component: AdminProducts,
});

type Product = {
  id?: string;
  slug: string;
  name_ar: string;
  name_fr: string;
  name_en: string;
  description_ar?: string | null;
  description_fr?: string | null;
  description_en?: string | null;
  brand?: string | null;
  category?: string | null;
  gender: "men" | "women" | "unisex";
  price: number;
  stock: number;
  size_ml?: number | null;
  concentration?: string | null;
  tags?: string[] | null;

  notes_top?: string[] | null;
  notes_heart?: string[] | null;
  notes_base?: string[] | null;
  images?: string[] | null;
  featured: boolean;
  active: boolean;
};

const empty: Product = {
  slug: "",
  name_ar: "",
  name_fr: "",
  name_en: "",
  gender: "unisex",
  price: 0,
  stock: 0,
  featured: false,
  active: true,
  images: [],
  tags: [],
};

function AdminProducts() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Product | null>(null);
  const [seoOpen, setSeoOpen] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const remove = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl">Products</h1>
        <button
          onClick={() => setEditing({ ...empty })}
          className="bg-obsidian text-sand px-4 py-2 text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-gold-soft hover:text-obsidian"
        >
          <Plus className="w-3.5 h-3.5" /> New product
        </button>
      </div>

      {isLoading && <p className="text-sm text-obsidian/60">Loading…</p>}

      {(() => {
        const out = products?.filter((p) => p.active && p.stock <= 0) ?? [];
        const low = products?.filter((p) => p.active && p.stock > 0 && p.stock <= LOW_STOCK) ?? [];
        if (!out.length && !low.length) return null;
        return (
          <div className="mb-6 border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
            <div className="font-medium mb-1 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              تنبيه المخزون / Stock alerts
            </div>
            {out.length > 0 && (
              <p className="text-red-700">
                نفدت الكمية ({out.length}): {out.map((p) => p.name_fr).join("، ")}
              </p>
            )}
            {low.length > 0 && (
              <p className="text-amber-800">
                كمية منخفضة ≤ {LOW_STOCK} ({low.length}):{" "}
                {low.map((p) => `${p.name_fr} (${p.stock})`).join("، ")}
              </p>
            )}
          </div>
        );
      })()}

      <div className="bg-white border border-obsidian/10 divide-y divide-obsidian/10">
        {products?.map((p) => (
          <div key={p.id}>
            <div className="grid grid-cols-12 items-center gap-3 px-4 py-3 text-sm">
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
                  {p.slug} · {p.gender}
                </div>
              </div>
              <div className="col-span-2">{Number(p.price).toLocaleString()} DZD</div>
              <div
                className={`col-span-1 text-xs ${p.stock <= 0 ? "text-red-700 font-semibold" : p.stock <= LOW_STOCK ? "text-amber-700 font-semibold" : ""}`}
              >
                Stock: {p.stock}
              </div>
              <div className="col-span-2 flex gap-2 text-[10px] uppercase tracking-widest">
                {p.active ? (
                  <span className="text-emerald-700">Active</span>
                ) : (
                  <span className="text-red-700">Hidden</span>
                )}
                {p.featured && <span className="text-gold">★ Featured</span>}
              </div>
              <div className="col-span-2 flex justify-end gap-1">
                <button
                  onClick={() => setSeoOpen(seoOpen === p.id ? null : p.id!)}
                  className={`p-2 hover:text-gold ${seoOpen === p.id ? "text-gold" : ""}`}
                  aria-label="Preview SEO"
                  title="معاينة SEO / SEO preview"
                >
                  <Search className="w-4 h-4" />
                </button>
                <a
                  href={`/offer/${p.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 text-obsidian/70 hover:text-gold-ink"
                  aria-label="Open landing page"
                  title="صفحة الهبوط / Landing page"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/offer/${p.slug}`;
                    navigator.clipboard.writeText(url);
                    toast.success("Landing URL copied");
                  }}
                  className="p-2 text-obsidian/70 hover:text-gold-ink"
                  aria-label="Copy landing URL"
                  title="نسخ رابط صفحة الهبوط"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setEditing(p as Product)}
                  className="p-2 text-obsidian/70 hover:text-gold-ink"
                  aria-label="Edit"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(p.id!)}
                  className="p-2 hover:text-red-600"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            {seoOpen === p.id && <SeoPreview product={p} />}
          </div>
        ))}
      </div>

      {editing && <ProductEditor product={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ProductEditor({ product, onClose }: { product: Product; onClose: () => void }) {
  const qc = useQueryClient();
  const [p, setP] = useState<Product>(product);
  const [saving, setSaving] = useState(false);
  const analyze = useServerFn(analyzeProductImage);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStage, setAnalysisStage] = useState("لم يبدأ التحليل بعد");
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisImage, setAnalysisImage] = useState<string | null>(null);
  const [review, setReview] = useState<ProductAnalysis | null>(null);

  useEffect(() => {
    if (!analyzing) return;
    const stages = [
      { at: 12, label: "جاري تجهيز الصورة…" },
      { at: 34, label: "جاري قراءة النص الظاهر على العبوة…" },
      { at: 62, label: "جاري استخراج معلومات المنتج…" },
      { at: 82, label: "جاري التحقق من النتائج…" },
    ];
    let index = 0;
    const timer = window.setInterval(() => {
      const next = stages[index];
      if (!next) return;
      setAnalysisProgress(next.at);
      setAnalysisStage(next.label);
      index += 1;
    }, 1800);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((s) => ({ ...s, [k]: v }));

  // Auto-generate the slug from the name while it hasn't been set manually.
  const setName = (k: "name_ar" | "name_fr" | "name_en", v: string) =>
    setP((s) => {
      const next = { ...s, [k]: v };
      const auto = slugify(next.name_en) || slugify(next.name_fr) || slugify(next.name_ar);
      const prevAuto = slugify(s.name_en) || slugify(s.name_fr) || slugify(s.name_ar);
      const untouched = !s.slug || s.slug === prevAuto;
      if (!s.id && untouched && auto) next.slug = auto;
      return next;
    });

  const csv = (arr?: string[] | null) => (arr ?? []).join(", ");
  const parseCsv = (v: string) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleImageUpload = async (file: File) => {
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file);
    if (error) return toast.error(error.message);
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    set("images", [...(p.images ?? []), data.publicUrl]);
    void runAnalysis(data.publicUrl);
  };

  const runAnalysis = async (url?: string) => {
    const image = url ?? p.images?.[0];
    if (!image) return toast.error("ارفع صورة المنتج أولًا");

    setAnalyzing(true);
    setAnalysisProgress(8);
    setAnalysisStage("جاري بدء التحليل…");
    setAnalysisError(null);
    setAnalysisImage(image);

    try {
      const timeout = new Promise<never>((_, reject) => {
        window.setTimeout(
          () =>
            reject(
              new Error("استغرق التحليل وقتًا أطول من المتوقع. تحقق من الاتصال ثم أعد المحاولة."),
            ),
          45000,
        );
      });
      const res = await Promise.race([analyze({ data: { imageUrl: image } }), timeout]);
      setAnalysisProgress(100);
      setAnalysisStage("اكتمل التحليل — راجع النتائج قبل الحفظ");
      setReview(res);
      toast.success("تم التحليل — راجع النتائج قبل الحفظ");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "تعذّر تحليل الصورة. أعد المحاولة.";
      setAnalysisError(message);
      setAnalysisStage("تعذّر إكمال التحليل");
      toast.error(message);
    } finally {
      setAnalyzing(false);
    }
  };

  const applyReview = () => {
    if (!review) return;
    setP((s) => {
      const next = { ...s };
      if (review.name_ar) next.name_ar = review.name_ar;
      if (review.name_fr) next.name_fr = review.name_fr;
      if (review.name_en) next.name_en = review.name_en;
      if (review.description_ar) next.description_ar = review.description_ar;
      if (review.brand) next.brand = review.brand;
      if (review.category) next.category = review.category;
      if (review.gender) next.gender = review.gender;
      if (review.size_ml) next.size_ml = review.size_ml;
      // Notes are applied only when the analysis actually returned printed notes.
      if (review.notes_top.length) next.notes_top = review.notes_top;
      if (review.notes_heart.length) next.notes_heart = review.notes_heart;
      if (review.notes_base.length) next.notes_base = review.notes_base;
      // Never auto-publish an AI-filled product: the admin reviews then saves.
      if (!s.id) next.active = false;
      const auto = slugify(next.name_en) || slugify(next.name_fr) || slugify(next.name_ar);
      if (
        !s.id &&
        (!s.slug || s.slug === slugify(s.name_en) || s.slug === slugify(s.name_fr)) &&
        auto
      )
        next.slug = auto;
      return next;
    });
    setReview(null);
    toast.success("تم تطبيق النتائج — راجع الحقول ثم اضغط Save للنشر");
  };

  const save = async () => {
    setSaving(true);
    try {
      const base =
        slugify(p.slug) ||
        slugify(p.name_en) ||
        slugify(p.name_fr) ||
        slugify(p.name_ar) ||
        `product-${Date.now()}`;

      // Guarantee a unique slug: check existing rows and suffix -2, -3, … if needed.
      const { data: taken } = await supabase
        .from("products")
        .select("id,slug")
        .like("slug", `${base}%`);
      const used = new Set((taken ?? []).filter((r) => r.id !== p.id).map((r) => r.slug));
      let slug = base;
      let n = 2;
      while (used.has(slug)) slug = `${base}-${n++}`;
      if (slug !== p.slug) set("slug", slug);

      const payload = {
        slug,
        name_ar: p.name_ar,
        name_fr: p.name_fr,
        name_en: p.name_en,
        description_ar: p.description_ar,
        description_fr: p.description_fr,
        description_en: p.description_en,
        brand: p.brand,
        category: p.category,
        gender: p.gender,
        price: Number(p.price),
        stock: Number(p.stock),
        size_ml: p.size_ml ? Number(p.size_ml) : null,
        concentration: p.concentration || null,
        tags: p.tags ?? [],
        notes_top: p.notes_top ?? [],
        notes_heart: p.notes_heart ?? [],
        notes_base: p.notes_base ?? [],
        images: p.images ?? [],
        featured: p.featured,
        active: p.active,
      };
      let { error } = p.id
        ? await supabase.from("products").update(payload).eq("id", p.id)
        : await supabase.from("products").insert(payload);

      // Race fallback: another save grabbed the slug between check and insert.
      if (error && /products_slug_key|duplicate key/i.test(error.message)) {
        const retrySlug = `${base}-${Date.now().toString(36).slice(-4)}`;
        set("slug", retrySlug);
        const retry = p.id
          ? await supabase
              .from("products")
              .update({ ...payload, slug: retrySlug })
              .eq("id", p.id)
          : await supabase.from("products").insert({ ...payload, slug: retrySlug });
        error = retry.error;
      }
      if (error) throw error;
      toast.success("Saved");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-obsidian/60 z-50 grid place-items-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-obsidian/10 px-6 py-4 sticky top-0 bg-white">
          <h2 className="font-serif text-xl">{p.id ? "Edit product" : "New product"}</h2>
          <button onClick={onClose} className="p-2 text-obsidian/70 hover:text-gold-ink">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4 text-sm">
          <Row label="Slug (URL) — يُولَّد تلقائيًا من الاسم">
            <input
              className={inp}
              value={p.slug}
              placeholder="auto"
              onChange={(e) => set("slug", e.target.value)}
              onBlur={(e) => set("slug", slugify(e.target.value))}
            />
          </Row>
          <div className="grid grid-cols-3 gap-3">
            <Row label="Name AR">
              <input
                dir="rtl"
                className={inp}
                value={p.name_ar}
                onChange={(e) => setName("name_ar", e.target.value)}
              />
            </Row>
            <Row label="Name FR">
              <input
                className={inp}
                value={p.name_fr}
                onChange={(e) => setName("name_fr", e.target.value)}
              />
            </Row>
            <Row label="Name EN">
              <input
                className={inp}
                value={p.name_en}
                onChange={(e) => setName("name_en", e.target.value)}
              />
            </Row>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Row label="Description AR">
              <textarea
                dir="rtl"
                className={inp}
                rows={3}
                value={p.description_ar ?? ""}
                onChange={(e) => set("description_ar", e.target.value)}
              />
            </Row>
            <Row label="Description FR">
              <textarea
                className={inp}
                rows={3}
                value={p.description_fr ?? ""}
                onChange={(e) => set("description_fr", e.target.value)}
              />
            </Row>
            <Row label="Description EN">
              <textarea
                className={inp}
                rows={3}
                value={p.description_en ?? ""}
                onChange={(e) => set("description_en", e.target.value)}
              />
            </Row>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <Row label="Brand">
              <input
                className={inp}
                value={p.brand ?? ""}
                onChange={(e) => set("brand", e.target.value)}
              />
            </Row>
            <Row label="Category">
              <input
                className={inp}
                value={p.category ?? ""}
                onChange={(e) => set("category", e.target.value)}
              />
            </Row>
            <Row label="Gender">
              <select
                className={inp}
                value={p.gender}
                onChange={(e) => set("gender", e.target.value as Product["gender"])}
              >
                <option value="men">men</option>
                <option value="women">women</option>
                <option value="unisex">unisex</option>
              </select>
            </Row>
            <Row label="Size (ml)">
              <input
                type="number"
                className={inp}
                value={p.size_ml ?? ""}
                onChange={(e) => set("size_ml", e.target.value ? Number(e.target.value) : null)}
              />
            </Row>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Row label="Concentration (اتركها فارغة إذا غير مؤكدة)">
              <select
                className={inp}
                value={p.concentration ?? ""}
                onChange={(e) => set("concentration", e.target.value || null)}
              >
                <option value="">غير محدد</option>
                {CONCENTRATIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Row>
            <Row label="Tags (فلاتر السوق الجزائري)">
              <div className="flex flex-wrap gap-1.5 py-1">
                {CATALOG_TAGS.map((t) => {
                  const on = (p.tags ?? []).includes(t);
                  return (
                    <button
                      type="button"
                      key={t}
                      onClick={() =>
                        set(
                          "tags",
                          on ? (p.tags ?? []).filter((x) => x !== t) : [...(p.tags ?? []), t],
                        )
                      }
                      className={`px-2.5 py-1 text-[11px] border ${on ? "bg-obsidian text-white border-obsidian" : "border-obsidian/20 text-obsidian/70"}`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </Row>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Row label="Price (DZD)">
              <input
                type="number"
                className={inp}
                value={p.price}
                onChange={(e) => set("price", Number(e.target.value))}
              />
            </Row>
            <Row label="Stock">
              <input
                type="number"
                className={inp}
                value={p.stock}
                onChange={(e) => set("stock", Number(e.target.value))}
              />
            </Row>
          </div>

          <VariantsEditor productId={p.id} />
          <Row label="Top notes (comma separated)">
            <input
              className={inp}
              value={csv(p.notes_top)}
              onChange={(e) => set("notes_top", parseCsv(e.target.value))}
            />
          </Row>
          <Row label="Heart notes">
            <input
              className={inp}
              value={csv(p.notes_heart)}
              onChange={(e) => set("notes_heart", parseCsv(e.target.value))}
            />
          </Row>
          <Row label="Base notes">
            <input
              className={inp}
              value={csv(p.notes_base)}
              onChange={(e) => set("notes_base", parseCsv(e.target.value))}
            />
          </Row>

          <div>
            <div className="text-xs uppercase tracking-widest mb-2">Images</div>
            <div className="flex flex-wrap gap-2 mb-2">
              {p.images?.map((url, i) => (
                <div key={i} className="relative">
                  <img
                    src={url}
                    alt=""
                    className="w-20 h-20 object-cover border border-obsidian/10"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        "images",
                        p.images!.filter((_, j) => j !== i),
                      )
                    }
                    className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 text-xs grid place-items-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f);
                  e.target.value = "";
                }}
                className="text-xs"
              />
              <button
                type="button"
                onClick={() => runAnalysis()}
                disabled={analyzing || !(p.images ?? []).length}
                className="flex items-center gap-2 px-3 py-2 text-[11px] uppercase tracking-widest border border-gold-ink text-gold-ink hover:bg-gold-ink hover:text-primary-foreground disabled:opacity-40"
              >
                {analyzing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {analyzing ? "جاري التحليل…" : "تحليل الصورة بالذكاء الاصطناعي"}
              </button>
            </div>

            {(analyzing || analysisError) && (
              <div
                className={`mt-3 border px-4 py-3 ${analysisError ? "border-red-300 bg-red-50" : "border-gold-ink/30 bg-sand/60"}`}
                role="status"
                aria-live="polite"
                dir="rtl"
              >
                <div className="flex items-start gap-3">
                  {analysisError ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  ) : (
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 animate-pulse text-gold-ink" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${analysisError ? "text-red-800" : "text-obsidian"}`}
                    >
                      {analysisStage}
                    </div>
                    {analyzing && (
                      <>
                        <Progress
                          value={analysisProgress}
                          className="mt-3 h-2 bg-obsidian/10"
                          aria-label="تقدم تحليل الصورة"
                        />
                        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-obsidian/60">
                          <span>{analysisProgress}%</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="h-3 w-3" /> قد يستغرق حتى 45 ثانية
                          </span>
                        </div>
                      </>
                    )}
                    {analysisError && (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <p className="text-xs leading-5 text-red-700">{analysisError}</p>
                        {analysisImage && (
                          <button
                            type="button"
                            onClick={() => runAnalysis(analysisImage)}
                            className="inline-flex shrink-0 items-center gap-1 border border-red-300 px-2.5 py-1.5 text-[11px] text-red-800 hover:bg-red-100"
                          >
                            <RefreshCw className="h-3 w-3" /> إعادة المحاولة
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <p className="mt-2 text-[11px] text-obsidian/60">
              يقرأ النظام النص الظاهر على العبوة فقط ويترك أي معلومة غير مؤكدة فارغة.
            </p>
          </div>

          {review && (
            <div className="border border-gold-ink/40 bg-amber-50/60 p-4 space-y-3" dir="rtl">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-widest font-medium">
                  مراجعة نتائج الذكاء الاصطناعي — الثقة: {review.confidence}
                </div>
                <button
                  type="button"
                  onClick={() => setReview(null)}
                  className="p-1 hover:text-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[11px] text-amber-900">
                تُقرأ العلامة والاسم من الصورة فقط. الحقول غير المؤكدة تُترك فارغة، ولن يُنشر المنتج
                تلقائيًا.
              </p>

              {review.unverified.length > 0 && (
                <p className="text-[11px] text-amber-800">
                  تحتاج مراجعتك: {review.unverified.join("، ")}
                </p>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <Row label={<StatusLabel text="العلامة" status={review.status["brand"]} />}>
                  <input
                    className={inp}
                    value={review.brand ?? ""}
                    placeholder="غير مؤكد"
                    onChange={(e) => setReview({ ...review, brand: e.target.value || null })}
                  />
                </Row>
                <Row
                  label={<StatusLabel text="الاسم بالعربية" status={review.status["name_ar"]} />}
                >
                  <input
                    dir="rtl"
                    className={inp}
                    value={review.name_ar ?? ""}
                    placeholder="غير مؤكد"
                    onChange={(e) => setReview({ ...review, name_ar: e.target.value || null })}
                  />
                </Row>
                <Row
                  label={<StatusLabel text="الاسم بالإنجليزية" status={review.status["name_en"]} />}
                >
                  <input
                    className={inp}
                    value={review.name_en ?? ""}
                    placeholder="غير مؤكد"
                    onChange={(e) => setReview({ ...review, name_en: e.target.value || null })}
                  />
                </Row>
              </div>
              <Row label={<StatusLabel text="الاسم بالفرنسية" status={review.status["name_fr"]} />}>
                <input
                  className={inp}
                  value={review.name_fr ?? ""}
                  placeholder="غير مؤكد"
                  onChange={(e) => setReview({ ...review, name_fr: e.target.value || null })}
                />
              </Row>
              <Row
                label={
                  <StatusLabel text="الوصف بالعربية" status={review.status["description_ar"]} />
                }
              >
                <textarea
                  dir="rtl"
                  rows={4}
                  className={inp}
                  value={review.description_ar ?? ""}
                  placeholder="غير مؤكد"
                  onChange={(e) => setReview({ ...review, description_ar: e.target.value || null })}
                />
              </Row>
              <div className="grid sm:grid-cols-3 gap-3">
                <Row
                  label={<StatusLabel text="الفئة (اقتراح)" status={review.status["category"]} />}
                >
                  <input
                    list="ai-category-options"
                    className={inp}
                    value={review.category ?? ""}
                    placeholder="اقترح فئة أو اتركها فارغة"
                    onChange={(e) => setReview({ ...review, category: e.target.value || null })}
                  />
                  <datalist id="ai-category-options">
                    {["niche", "designer", "oriental", "fresh", "floral", "woody"].map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </Row>
                <Row label={<StatusLabel text="الجمهور" status={review.status["gender"]} />}>
                  <select
                    className={inp}
                    value={review.gender ?? ""}
                    onChange={(e) =>
                      setReview({
                        ...review,
                        gender: (e.target.value || null) as ProductAnalysis["gender"],
                      })
                    }
                  >
                    <option value="">غير مؤكد</option>
                    <option value="men">men</option>
                    <option value="women">women</option>
                    <option value="unisex">unisex</option>
                  </select>
                </Row>
                <Row label={<StatusLabel text="الحجم (ml)" status={review.status["size_ml"]} />}>
                  <input
                    type="number"
                    className={inp}
                    value={review.size_ml ?? ""}
                    placeholder="غير مؤكد"
                    onChange={(e) =>
                      setReview({
                        ...review,
                        size_ml: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </Row>
              </div>
              <p className="text-[11px] text-obsidian/60">
                الهرم العطري (Top/Heart/Base) لا يُملأ من الصورة — أدخله يدويًا من مصدر موثوق.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={applyReview}
                  className="px-4 py-2 text-[11px] uppercase tracking-widest bg-obsidian text-sand hover:bg-gold-soft hover:text-obsidian"
                >
                  تطبيق على النموذج
                </button>
                <button
                  type="button"
                  onClick={() => runAnalysis()}
                  disabled={analyzing}
                  className="px-4 py-2 text-[11px] uppercase tracking-widest border border-obsidian/20 hover:border-gold disabled:opacity-40"
                >
                  إعادة التحليل
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-6 pt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={p.featured}
                onChange={(e) => set("featured", e.target.checked)}
              />{" "}
              Featured
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={p.active}
                onChange={(e) => set("active", e.target.checked)}
              />{" "}
              Active
            </label>
          </div>

          {p.slug && (
            <div className="pt-4 border-t border-obsidian/10 -mx-6">
              <div className="px-6 pb-2 text-xs uppercase tracking-widest text-obsidian/70">
                Landing page SEO preview (live)
              </div>
              <SeoPreview product={p} />
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-obsidian/10 px-6 py-4 sticky bottom-0 bg-white">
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

const inp =
  "w-full border border-obsidian/20 px-3 py-2 text-sm bg-white text-obsidian placeholder:text-obsidian/40 focus:outline-none focus:border-gold-ink";

function StatusLabel({ text, status }: { text: string; status?: "confirmed" | "needs_review" }) {
  return (
    <span className="inline-flex items-center gap-2">
      {text}
      {status && (
        <span
          className={`normal-case tracking-normal text-[10px] px-1.5 py-0.5 rounded ${
            status === "confirmed"
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-900"
          }`}
        >
          {status === "confirmed" ? "مؤكدة" : "تحتاج مراجعة"}
        </span>
      )}
    </span>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-obsidian/70 block mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}
