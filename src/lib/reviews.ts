import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ProductReview = {
  id: string;
  product_id: string;
  author_name: string;
  rating: number;
  body: string | null;
  lang: string;
  review_date: string;
  approved: boolean;
  created_at: string;
};

const TABLE = "product_reviews" as never;

/** Public: approved reviews only (RLS enforces this too). */
export function useProductReviews(productId: string | undefined) {
  return useQuery({
    queryKey: ["product-reviews", productId],
    enabled: !!productId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLE)
        .select("*")
        .eq("product_id", productId!)
        .eq("approved", true)
        .order("review_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ProductReview[];
    },
  });
}

/** Admin: every review, pending first. */
export function useAllReviews() {
  return useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLE)
        .select("*")
        .order("approved", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ProductReview[];
    },
  });
}

export type ReviewInput = {
  product_id: string;
  author_name: string;
  rating: number;
  body?: string | null;
  lang?: string;
  review_date?: string;
  approved?: boolean;
};

export function useReviewMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-reviews"] });
    qc.invalidateQueries({ queryKey: ["product-reviews"] });
  };

  const create = useMutation({
    mutationFn: async (input: ReviewInput) => {
      const { error } = await supabase.from(TABLE).insert(input as never);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ReviewInput> }) => {
      const { error } = await supabase
        .from(TABLE)
        .update(patch as never)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(TABLE).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function averageRating(reviews: { rating: number }[]) {
  if (reviews.length === 0) return null;
  const v = reviews.reduce((s, r) => s + Number(r.rating), 0) / reviews.length;
  return Math.round(v * 10) / 10;
}
