import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  imageUrl: z.string().url().max(2000),
});

export type FieldStatus = "confirmed" | "needs_review";

export type ProductAnalysis = {
  brand: string | null;
  perfume_name: string | null;
  name_ar: string | null;
  name_fr: string | null;
  name_en: string | null;
  description_ar: string | null;
  category: string | null;
  gender: "men" | "women" | "unisex" | null;
  size_ml: number | null;
  notes_top: string[];
  notes_heart: string[];
  notes_base: string[];
  confidence: "high" | "medium" | "low";
  unverified: string[];
  status: Record<string, FieldStatus>;
};

const SYSTEM = `أنت مساعد يقرأ صور عبوات العطور لمتجر جزائري. مهمتك محدودة جدًا.
ما يُسمح به:
- قراءة اسم العلامة (brand) واسم العطر (perfume_name) من النص المطبوع على العبوة فقط.
- قراءة الحجم (size_ml) فقط إذا كان الرقم + وحدة ml/مل مطبوعًا فعليًا وواضحًا على العبوة، وإلا null.
- قراءة الجنس (gender) فقط إذا كان مطبوعًا نصًا (Pour Homme / Pour Femme / Unisex)، وإلا null.
ما هو ممنوع منعًا باتًا:
- ممنوع وضع اسم العطر أو اسم العلامة داخل notes_top أو notes_heart أو notes_base.
- ممنوع تخمين الهرم العطري (النوتات) من الصورة إطلاقًا: أعد notes_top و notes_heart و notes_base كمصفوفات فارغة دائمًا إلا إذا كانت النوتات مكتوبة حرفيًا على العبوة.
- ممنوع تخمين الحجم أو الجنس أو الفئة أو أي ادعاء عن الثبات أو الفوحان أو المكونات.
category: اقترح فئة عامة واحدة فقط من: niche, designer, oriental, fresh, floral, woody. إذا لم تكن واثقًا اتركها null. الفئة اقتراح قابل للتعديل دائمًا.
description_ar: وصف عربي احترافي قصير (2-3 جمل) مبني فقط على المؤكد (العلامة، الاسم، شكل/لون العبوة). بدون أي ادعاء عن الثبات أو الفوحان أو النوتات. إذا لم يُقرأ اسم أو علامة، أعد null.
الأسماء: name_en = "Brand Perfume Name" كما هو مطبوع. name_fr نفسه. name_ar نسخة عربية معقولة من الاسم التجاري.
unverified: أسماء الحقول التي تحتاج تأكيد المدير.
أعد JSON فقط:
{"brand":string|null,"perfume_name":string|null,"name_ar":string|null,"name_fr":string|null,"name_en":string|null,"description_ar":string|null,"category":string|null,"gender":"men"|"women"|"unisex"|null,"size_ml":number|null,"size_printed_on_label":boolean,"notes_top":string[],"notes_heart":string[],"notes_base":string[],"notes_printed_on_label":boolean,"confidence":"high"|"medium"|"low","unverified":string[]}`;

export const analyzeProductImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<ProductAnalysis> => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr) throw new Error(roleErr.message);
    if (!isAdmin) throw new Error("Forbidden: admin only");

    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": key,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        messages: [
          { role: "system", content: SYSTEM },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "اقرأ العلامة واسم العطر من الصورة فقط وأعد JSON. لا تخمّن النوتات أو الحجم أو الجنس.",
              },
              { type: "image_url", image_url: { url: data.imageUrl } },
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429) throw new Error("تم تجاوز حد الطلبات، حاول بعد قليل.");
    if (res.status === 402) throw new Error("نفد رصيد الذكاء الاصطناعي. أضف رصيدًا للمتابعة.");
    if (!res.ok) throw new Error(`AI error ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = json.choices?.[0]?.message?.content ?? "";
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ""));
    } catch {
      throw new Error("تعذّر تحليل رد الذكاء الاصطناعي.");
    }

    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
    const arr = (v: unknown) =>
      Array.isArray(v)
        ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim())
        : [];

    const brand = str(parsed["brand"]);
    const perfumeName = str(parsed["perfume_name"]);
    const genderRaw = str(parsed["gender"]);
    const gender =
      genderRaw === "men" || genderRaw === "women" || genderRaw === "unisex" ? genderRaw : null;

    // Notes are only kept when the model states they are printed on the packaging,
    // and never when they simply echo the brand or perfume name.
    const notesPrinted = parsed["notes_printed_on_label"] === true;
    const banned = new Set(
      [brand, perfumeName, str(parsed["name_en"]), str(parsed["name_fr"]), str(parsed["name_ar"])]
        .filter((x): x is string => !!x)
        .flatMap((x) => [x.toLowerCase(), ...x.toLowerCase().split(/\s+/)]),
    );
    const cleanNotes = (v: unknown) =>
      notesPrinted ? arr(v).filter((n) => !banned.has(n.toLowerCase())) : [];

    const notes_top = cleanNotes(parsed["notes_top"]);
    const notes_heart = cleanNotes(parsed["notes_heart"]);
    const notes_base = cleanNotes(parsed["notes_base"]);

    // Size only survives when the model confirms it is printed on the bottle/box.
    const sizePrinted = parsed["size_printed_on_label"] === true;
    const sizeRaw = parsed["size_ml"];
    const size_ml = sizePrinted && typeof sizeRaw === "number" && sizeRaw > 0 ? sizeRaw : null;

    const allowedCategories = ["niche", "designer", "oriental", "fresh", "floral", "woody"];
    const categoryRaw = str(parsed["category"])?.toLowerCase() ?? null;
    const category = categoryRaw && allowedCategories.includes(categoryRaw) ? categoryRaw : null;

    const confidence =
      parsed["confidence"] === "high" || parsed["confidence"] === "medium"
        ? (parsed["confidence"] as "high" | "medium")
        : "low";

    const nameAr = str(parsed["name_ar"]);
    const nameFr = str(parsed["name_fr"]);
    const nameEn = str(parsed["name_en"]);
    const descAr = str(parsed["description_ar"]);

    // A field is "confirmed" only when it was read from the packaging with enough confidence.
    const nameConfident = !!(brand && perfumeName) && confidence !== "low";
    const status: Record<string, FieldStatus> = {
      brand: brand && nameConfident ? "confirmed" : "needs_review",
      name_ar: nameAr && nameConfident ? "confirmed" : "needs_review",
      name_fr: nameFr && nameConfident ? "confirmed" : "needs_review",
      name_en: nameEn && nameConfident ? "confirmed" : "needs_review",
      description_ar: descAr && nameConfident ? "confirmed" : "needs_review",
      category: "needs_review",
      gender: gender ? "confirmed" : "needs_review",
      size_ml: size_ml ? "confirmed" : "needs_review",
      notes:
        notes_top.length || notes_heart.length || notes_base.length ? "confirmed" : "needs_review",
    };

    const unverified = Object.entries(status)
      .filter(([, s]) => s === "needs_review")
      .map(([k]) => k);

    return {
      brand,
      perfume_name: perfumeName,
      name_ar: nameAr,
      name_fr: nameFr,
      name_en: nameEn,
      description_ar: descAr,
      category,
      gender,
      size_ml,
      notes_top,
      notes_heart,
      notes_base,
      confidence,
      unverified,
      status,
    };
  });
