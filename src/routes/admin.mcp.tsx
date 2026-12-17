import { STORE } from "@/config/store";
import { createFileRoute, redirect } from "@tanstack/react-router";
import * as React from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Plug, Copy, ShieldCheck, Eye } from "lucide-react";
import { verifyAdmin } from "@/lib/auth.functions";

export const Route = createFileRoute("/admin/mcp")({
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/admin/login" });
    try {
      await verifyAdmin();
    } catch {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: McpDocsPage,
});

type Field = { name: string; type: string; required?: boolean; desc: string };
type Tool = {
  name: string;
  title: string;
  admin: boolean;
  readOnly: boolean;
  desc: string;
  fields: Field[];
  args: Record<string, unknown>;
  response: unknown;
};

const TOOLS: Tool[] = [
  {
    name: "list_products",
    title: "List products",
    admin: false,
    readOnly: true,
    desc: "يعرض قائمة العطور في الكتالوج مع إمكانية البحث والتصفية.",
    fields: [
      { name: "search", type: "string", desc: "بحث في الاسم (عربي / فرنسي / إنجليزي)." },
      { name: "gender", type: "string", desc: "تصفية حسب الفئة: men, women, unisex." },
      { name: "only_active", type: "boolean", desc: "المنتجات المعروضة فقط. الافتراضي true." },
      { name: "limit", type: "integer (1-100)", desc: "عدد النتائج. الافتراضي 25." },
    ],
    args: { search: "oud", gender: "men", only_active: true, limit: 2 },
    response: {
      products: [
        {
          id: "0f2b1c9a-3d4e-4a91-8b21-7c5d6e8f1a22",
          slug: "royal-oud",
          name_ar: "رويال عود",
          name_fr: "Royal Oud",
          name_en: "Royal Oud",
          brand: STORE.name,
          gender: "men",
          price: 6900,
          compare_at_price: 8900,
          stock: 14,
          size_ml: 100,
          featured: true,
          active: true,
        },
      ],
    },
  },
  {
    name: "get_product",
    title: "Get product",
    admin: false,
    readOnly: true,
    desc: "تفاصيل منتج واحد كاملة (الأوصاف، هرم العطر، الصور) عبر slug أو id.",
    fields: [
      {
        name: "slug",
        type: "string",
        desc: "الـslug كما في /products/{slug}. مطلوب إن لم يُرسل id.",
      },
      { name: "id", type: "uuid", desc: "معرّف المنتج. مطلوب إن لم يُرسل slug." },
    ],
    args: { slug: "royal-oud" },
    response: {
      product: {
        id: "0f2b1c9a-3d4e-4a91-8b21-7c5d6e8f1a22",
        slug: "royal-oud",
        name_ar: "رويال عود",
        description_ar: "عطر شرقي فاخر بلمسة عود...",
        gender: "men",
        price: 6900,
        stock: 14,
        size_ml: 100,
        notes_top: ["برغموت", "زعفران"],
        notes_heart: ["ورد", "عود"],
        notes_base: ["عنبر", "مسك"],
        images: ["https://.../royal-oud.jpg"],
        featured: true,
        active: true,
      },
    },
  },
  {
    name: "list_orders",
    title: "List orders",
    admin: true,
    readOnly: true,
    desc: "قائمة طلبات الدفع عند الاستلام مع بيانات العميل. تتطلب حساب أدمن.",
    fields: [
      { name: "status", type: "string", desc: "new, confirmed, shipped, delivered, cancelled." },
      { name: "limit", type: "integer (1-100)", desc: "عدد النتائج. الافتراضي 20." },
    ],
    args: { status: "new", limit: 2 },
    response: {
      orders: [
        {
          id: "9a1f4c22-77bb-4e0c-9a51-2c3d4e5f6a70",
          order_number: "ORD-1020",
          customer_name: "أمين ب.",
          phone: "0555123456",
          wilaya_name: "Alger",
          commune: "Bab Ezzouar",
          address: "Cité 1200 logements, Bt 4",
          shipping_method: "home",
          shipping_cost: 600,
          subtotal: 6900,
          total: 7500,
          status: "new",
          synced_to_sheets: true,
          created_at: "2026-07-30T18:22:11.402Z",
        },
      ],
    },
  },
  {
    name: "get_order",
    title: "Get order",
    admin: true,
    readOnly: true,
    desc: "طلب واحد مع أسطر المنتجات عبر رقم الطلب. تتطلب حساب أدمن.",
    fields: [
      { name: "order_number", type: "string", required: true, desc: "رقم الطلب، مثل ORD-1020." },
    ],
    args: { order_number: "ORD-1020" },
    response: {
      order: {
        id: "9a1f4c22-77bb-4e0c-9a51-2c3d4e5f6a70",
        order_number: "ORD-1020",
        customer_name: "أمين ب.",
        phone: "0555123456",
        wilaya_name: "Alger",
        total: 7500,
        status: "new",
      },
      items: [
        {
          id: "3b7e1d05-9f2a-4c88-bd10-51a2b3c4d5e6",
          order_id: "9a1f4c22-77bb-4e0c-9a51-2c3d4e5f6a70",
          product_id: "0f2b1c9a-3d4e-4a91-8b21-7c5d6e8f1a22",
          product_name: "رويال عود",
          unit_price: 6900,
          quantity: 1,
        },
      ],
    },
  },
  {
    name: "update_order_status",
    title: "Update order status",
    admin: true,
    readOnly: false,
    desc: "تغيير حالة الطلب. تتطلب حساب أدمن.",
    fields: [
      { name: "order_number", type: "string", required: true, desc: "رقم الطلب، مثل ORD-1020." },
      {
        name: "status",
        type: "enum",
        required: true,
        desc: "new | confirmed | shipped | delivered | cancelled",
      },
    ],
    args: { order_number: "ORD-1020", status: "confirmed" },
    response: {
      order: {
        id: "9a1f4c22-77bb-4e0c-9a51-2c3d4e5f6a70",
        order_number: "ORD-1020",
        status: "confirmed",
      },
    },
  },
];

const MCP_URL = `${STORE.url}/mcp`;

function copy(text: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success("تم النسخ"),
    () => toast.error("تعذّر النسخ"),
  );
}

function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <div className="relative group">
      {label && (
        <div className="text-[10px] uppercase tracking-widest text-obsidian/40 mb-1">{label}</div>
      )}
      <pre
        dir="ltr"
        className="bg-obsidian text-sand/90 text-[11px] leading-relaxed p-4 overflow-x-auto whitespace-pre"
      >
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={() => copy(code)}
        className="absolute top-0 end-0 mt-[22px] me-2 p-1.5 bg-sand/10 hover:bg-gold/30 text-sand"
        aria-label="Copy"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function curlFor(tool: Tool) {
  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: tool.name, arguments: tool.args },
  };
  return `curl -X POST ${MCP_URL} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer $ACCESS_TOKEN" \\
  -d '${JSON.stringify(body, null, 2)}'`;
}

function McpDocsPage() {
  return (
    <div className="max-w-4xl space-y-8" dir="rtl">
      <header className="flex items-center gap-3">
        <Plug className="w-5 h-5 text-gold" />
        <div>
          <h1 className="font-serif text-2xl">توثيق أدوات MCP</h1>
          <p className="text-sm text-obsidian/60">
            الأدوات المتاحة للوكلاء الأذكياء (ChatGPT، Claude، Cursor…) عبر خادم المتجر.
          </p>
        </div>
      </header>

      <section className="bg-white border border-obsidian/10 p-6 space-y-3">
        <h2 className="font-serif text-lg">نقطة الاتصال</h2>
        <div className="flex items-center gap-2 flex-wrap" dir="ltr">
          <code className="bg-sand px-3 py-1.5 text-xs">{MCP_URL}</code>
          <button
            onClick={() => copy(MCP_URL)}
            className="px-3 py-1.5 text-[10px] uppercase tracking-widest border border-obsidian/20 hover:border-gold"
          >
            نسخ
          </button>
        </div>
        <p className="text-sm text-obsidian/70 leading-relaxed">
          الخادم محمي بـ OAuth 2.1. عند الربط من أي عميل MCP يُطلب تسجيل الدخول بحساب المتجر، ثم
          تُنفَّذ الأدوات بصلاحيات ذلك الحساب — أدوات الطلبات لا تعمل إلا لحسابات الأدمن.
        </p>
        <p className="text-sm text-obsidian/70">
          كل الطلبات بصيغة JSON-RPC 2.0 مع <code className="text-xs">method: "tools/call"</code> و
          <code className="text-xs"> params.name</code> و
          <code className="text-xs"> params.arguments</code>.
        </p>
      </section>

      {TOOLS.map((tool) => (
        <section key={tool.name} className="bg-white border border-obsidian/10 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="font-serif text-lg" dir="ltr">
                {tool.name}
              </h2>
              <p className="text-sm text-obsidian/70 mt-1">{tool.desc}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest px-2 py-1 border border-obsidian/20 flex items-center gap-1">
                <Eye className="w-3 h-3" /> {tool.readOnly ? "قراءة فقط" : "يعدّل بيانات"}
              </span>
              {tool.admin && (
                <span className="text-[10px] uppercase tracking-widest px-2 py-1 bg-gold/15 text-obsidian flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> أدمن
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-widest text-obsidian/40 mb-2">
              حقول arguments
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border border-obsidian/10">
                <thead className="bg-sand text-[10px] uppercase tracking-widest text-obsidian/60">
                  <tr>
                    <th className="text-start p-2">الحقل</th>
                    <th className="text-start p-2">النوع</th>
                    <th className="text-start p-2">إلزامي</th>
                    <th className="text-start p-2">الوصف</th>
                  </tr>
                </thead>
                <tbody>
                  {tool.fields.map((f) => (
                    <tr key={f.name} className="border-t border-obsidian/10">
                      <td className="p-2 font-mono text-xs" dir="ltr">
                        {f.name}
                      </td>
                      <td className="p-2 text-xs text-obsidian/70" dir="ltr">
                        {f.type}
                      </td>
                      <td className="p-2 text-xs">
                        {f.required ? <span className="text-gold">نعم</span> : "لا"}
                      </td>
                      <td className="p-2 text-obsidian/70">{f.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <CodeBlock label="مثال نداء (curl)" code={curlFor(tool)} />
          <CodeBlock
            label="مثال استجابة (structuredContent)"
            code={JSON.stringify(tool.response, null, 2)}
          />
        </section>
      ))}

      <section className="bg-white border border-obsidian/10 p-6 space-y-3">
        <h2 className="font-serif text-lg">شكل الاستجابة العام</h2>
        <p className="text-sm text-obsidian/70">
          كل نداء يعيد غلاف JSON-RPC؛ الأمثلة أعلاه تمثل محتوى{" "}
          <code className="text-xs">result.structuredContent</code>، ونفس البيانات تأتي كنص في{" "}
          <code className="text-xs">result.content[0].text</code>.
        </p>
        <CodeBlock
          code={`{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [{ "type": "text", "text": "{ ... }" }],
    "structuredContent": { "...": "..." }
  }
}`}
        />
        <p className="text-sm text-obsidian/70">
          عند الفشل يعود <code className="text-xs">result.isError: true</code> مع رسالة الخطأ داخل{" "}
          <code className="text-xs">content[0].text</code> (مثل: Not authenticated، Order not
          found).
        </p>
      </section>
    </div>
  );
}
