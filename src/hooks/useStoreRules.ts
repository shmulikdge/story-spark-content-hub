import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { RuleMap, StoreRule } from "@/lib/compliance";

export function useStoreRules() {
  return useQuery({
    queryKey: ["store-rules"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<RuleMap> => {
      const { data, error } = await supabase.from("store_compliance_rules").select("slug,allow_static_price,image_policy,link_rel");
      if (error) throw error;
      return Object.fromEntries(((data ?? []) as unknown as StoreRule[]).map((r) => [r.slug, r]));
    },
  });
}
