import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { toast } from "sonner";
import { Check, Trash2, Star } from "lucide-react";
import { useProducts } from "@/lib/products";
import { useAllReviews, useReviewMutations } from "@/lib/reviews";

export const Route = createFileRoute("/admin/reviews")({
  head: () => ({
    meta: [{ title: "Reviews — Admin" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminReviews,
});

function AdminReviews() {
  const { data: products } = useProducts();
  const { data: reviews, isLoading } = useAllReviews();
  const { create, update, remove } = useReviewMutations();

  const [productId, setProductId] = React.useState("");
  const [author, setAuthor] = React.useState("");
  const [rating, setRating] = React.useState(5);
  const [body, setBody] = React.useState("");
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [approved, setApproved] = React.useState(false);

  const productName = (id: string) => {
    const p = (products ?? []).find((x) => x.id === id);
    return p ? p.name_fr || p.name_en : id.slice(0, 8);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !author.trim()) {
      toast.error("Choose a product and enter the customer name");
      return;
    }
    try {
      await create.mutateAsync({
        product_id: productId,
        author_name: author.trim(),
        rating,
        body: body.trim() || null,
        review_date: date,
        approved,
      });
      setAuthor("");
      setBody("");
      setRating(5);
      setApproved(false);
      toast.success("Review saved");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const pending = (reviews ?? []).filter((r) => !r.approved);
  const live = (reviews ?? []).filter((r) => r.approved);

  const Row = ({ r }: { r: (typeof live)[number] }) => (
    <li className="border border-obsidian/10 bg-white p-4 flex flex-wrap items-start gap-3 justify-between">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-widest text-obsidian/50">
          {productName(r.product_id)}
        </p>
        <p className="font-medium">
          {r.author_name}
          <span className="ms-2 inline-flex items-center gap-0.5 align-middle">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${i <= r.rating ? "fill-gold text-gold" : "text-obsidian/20"}`}
              />
            ))}
          </span>
        </p>
        {r.body && <p className="text-sm text-obsidian/70 mt-1 max-w-2xl">{r.body}</p>}
        <p className="text-[11px] text-obsidian/40 mt-1">{r.review_date}</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => update.mutate({ id: r.id, patch: { approved: !r.approved } })}
          className="px-3 py-2 text-xs uppercase tracking-widest border border-obsidian/20 hover:border-gold flex items-center gap-1.5"
        >
          <Check className="w-3.5 h-3.5" /> {r.approved ? "Unpublish" : "Approve"}
        </button>
        <button
          onClick={() => {
            if (confirm("Delete this review?")) remove.mutate(r.id);
          }}
          className="px-3 py-2 text-xs uppercase tracking-widest border border-red-300 text-red-600 hover:bg-red-50 flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" /> Delete
        </button>
      </div>
    </li>
  );

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-2xl">Customer reviews</h1>

      <form
        onSubmit={submit}
        className="border border-obsidian/10 bg-white p-5 grid gap-4 md:grid-cols-2"
      >
        <label className="text-xs uppercase tracking-widest text-obsidian/60">
          Product
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm normal-case tracking-normal"
          >
            <option value="">— choose —</option>
            {(products ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name_fr || p.name_en}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs uppercase tracking-widest text-obsidian/60">
          Customer name
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm normal-case tracking-normal"
          />
        </label>

        <label className="text-xs uppercase tracking-widest text-obsidian/60">
          Rating
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} ★
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs uppercase tracking-widest text-obsidian/60">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm"
          />
        </label>

        <label className="text-xs uppercase tracking-widest text-obsidian/60 md:col-span-2">
          Review text
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            className="mt-1 w-full border border-obsidian/20 px-3 py-2 text-sm normal-case tracking-normal"
          />
        </label>

        <label className="flex items-center gap-2 text-xs uppercase tracking-widest text-obsidian/60">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />
          Publish immediately
        </label>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={create.isPending}
            className="bg-obsidian text-sand px-6 py-2.5 text-xs uppercase tracking-widest disabled:opacity-50"
          >
            {create.isPending ? "Saving…" : "Add review"}
          </button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-sm text-obsidian/60">Loading…</p>
      ) : (
        <>
          <section>
            <h2 className="text-xs uppercase tracking-widest text-obsidian/60 mb-3">
              Pending approval ({pending.length})
            </h2>
            {pending.length === 0 ? (
              <p className="text-sm text-obsidian/50">Nothing waiting.</p>
            ) : (
              <ul className="space-y-3">
                {pending.map((r) => (
                  <Row key={r.id} r={r} />
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="text-xs uppercase tracking-widest text-obsidian/60 mb-3">
              Published ({live.length})
            </h2>
            {live.length === 0 ? (
              <p className="text-sm text-obsidian/50">No published reviews yet.</p>
            ) : (
              <ul className="space-y-3">
                {live.map((r) => (
                  <Row key={r.id} r={r} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
