import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { countClicks, normalizeEarning, type AffiliateSource, type Earning } from "@/lib/affiliate";

const KEY = "affiliate";

export function useAffiliateSources() {
  return useQuery({
    queryKey: [KEY, "sources"],
    queryFn: async (): Promise<AffiliateSource[]> => {
      const { data, error } = await supabase.from("affiliate_sources").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({
        ...(r as unknown as AffiliateSource),
        min_payout_amount: Number(r["min_payout_amount"] ?? 0),
        default_commission_rate: r["default_commission_rate"] == null ? null : Number(r["default_commission_rate"]),
        base_domains: (r["base_domains"] as string[]) ?? [],
      }));
    },
  });
}

export function useAffiliateEarnings() {
  return useQuery({
    queryKey: [KEY, "earnings"],
    queryFn: async (): Promise<Earning[]> => {
      const { data, error } = await supabase.from("affiliate_earnings").select("*").order("period_month", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(normalizeEarning);
    },
  });
}

export function useAffiliateClicks() {
  return useQuery({
    queryKey: [KEY, "clicks"],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.from("affiliate_clicks").select("source_slug").limit(100000);
      if (error) throw error;
      return countClicks(data ?? []);
    },
  });
}

export function useAffiliateMutations() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: [KEY] });
  const saveEarning = useMutation({
    mutationFn: async (e: Earning) => {
      const { id: _id, ...row } = e;
      const { error } = await supabase
        .from("affiliate_earnings")
        .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: "source_slug,period_month" });
      if (error) throw error;
    },
    onSuccess: done,
  });
  const saveSource = useMutation({
    mutationFn: async (s: AffiliateSource) => {
      const { error } = await supabase.from("affiliate_sources").upsert(s, { onConflict: "slug" });
      if (error) throw error;
    },
    onSuccess: done,
  });
  return { saveEarning, saveSource };
}
