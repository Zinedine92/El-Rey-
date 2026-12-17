import { createFileRoute, redirect } from "@tanstack/react-router";
import * as React from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Settings as SettingsIcon } from "lucide-react";
import { verifyAdmin } from "@/lib/auth.functions";

export const Route = createFileRoute("/admin/settings")({
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/admin/login" });
    try {
      await verifyAdmin();
    } catch {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: SettingsPage,
});

const inputCls =
  "w-full border border-obsidian/15 px-3 py-2 text-sm bg-white text-obsidian placeholder:text-obsidian/40 focus:border-gold-ink outline-none font-mono";

function SettingsPage() {
  const [pixelId, setPixelId] = React.useState("");
  const [metaPixelId, setMetaPixelId] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("google_pixel_id, meta_pixel_id")
        .eq("id", true)
        .maybeSingle();
      if (error) toast.error(error.message);
      setPixelId(data?.google_pixel_id ?? "");
      setMetaPixelId(data?.meta_pixel_id ?? "");
      setLoading(false);
    })();
  }, []);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const meta = metaPixelId.trim();
    if (meta && !/^\d{8,20}$/.test(meta)) {
      toast.error("Meta Pixel ID must be numeric (8–20 digits)");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("site_settings")
      .update({
        google_pixel_id: pixelId.trim() || null,
        meta_pixel_id: meta || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Saved");
  };

  return (
    <div className="max-w-2xl space-y-6" dir="ltr">
      <header className="flex items-center gap-3">
        <SettingsIcon className="w-5 h-5 text-gold" />
        <h1 className="font-serif text-2xl">Site Settings</h1>
      </header>

      <form onSubmit={onSave} className="bg-white border border-obsidian/10 p-6 space-y-6">
        <div>
          <label
            htmlFor="google-pixel"
            className="block text-[10px] uppercase tracking-widest font-bold mb-2 text-obsidian/70"
          >
            Google Pixel / Tag ID
          </label>
          <input
            id="google-pixel"
            type="text"
            value={pixelId}
            disabled={loading}
            onChange={(e) => setPixelId(e.target.value)}
            placeholder="G-XXXXXXXXXX or AW-XXXXXXXXX"
            className={inputCls}
          />
          <p className="text-xs text-obsidian/70 mt-2">
            Supports GA4 (G-…), Google Ads (AW-…), or Universal Analytics (UA-…). Leave empty to
            disable.
          </p>
        </div>

        <div>
          <label
            htmlFor="meta-pixel"
            className="block text-[10px] uppercase tracking-widest font-bold mb-2 text-obsidian/70"
          >
            Meta (Facebook) Pixel ID
          </label>
          <input
            id="meta-pixel"
            type="text"
            inputMode="numeric"
            value={metaPixelId}
            disabled={loading}
            onChange={(e) => setMetaPixelId(e.target.value)}
            placeholder="1234567890123456"
            className={inputCls}
          />
          <p className="text-xs text-obsidian/70 mt-2">
            Numeric ID from Meta Events Manager. Enables PageView, ViewContent, AddToCart,
            InitiateCheckout and Purchase tracking. Leave empty to disable.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || loading}
          className="bg-obsidian text-sand px-6 py-3 text-xs uppercase tracking-widest hover:bg-gold-soft hover:text-obsidian transition disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </form>
    </div>
  );
}
