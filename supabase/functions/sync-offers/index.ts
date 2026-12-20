// סנכרון מחיר ומלאי להצעות של חנויות עם API, ובדיקת בריאות קישורים. מופעל ידנית מהאדמין או בקרון.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createSyncHandler, type SyncDb } from "./handler.ts";
import { ADAPTERS } from "./adapters/index.ts";

const service = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const db = (): SyncDb => {
  const c = service();
  return {
    async apiStores() {
      const { data, error } = await c.from("affiliate_sources").select("slug").eq("api_enabled", true).eq("is_active", true);
      if (error) throw error;
      return (data ?? []).map((r: { slug: string }) => r.slug);
    },
    async offers({ productIds, store, limit }) {
      let q = c.from("product_offers").select("id,product_id,store,external_product_id,affiliate_url,price,in_stock,price_source").order("last_synced_at", { ascending: true, nullsFirst: true }).limit(limit);
      if (productIds?.length) q = q.in("product_id", productIds);
      if (store) q = q.eq("store", store);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, price: r["price"] == null ? null : Number(r["price"]) })) as never;
    },
    async patchOffer(id, patch) {
      const { error } = await c.from("product_offers").update(patch).eq("id", id);
      if (error) throw error;
    },
    async syncProductPrice(productId, store, price, originalPrice) {
      await c.from("products").update({ price, original_price: originalPrice, is_active: true }).eq("id", productId).eq("source", store);
    },
  };
};

Deno.serve(createSyncHandler({
  env: (n) => Deno.env.get(n),
  db,
  adapters: ADAPTERS,
  isAdmin: async (authorization) => {
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new Error("UNAUTHORIZED");
    const { data: admin, error: roleError } = await client.rpc("is_admin");
    return !roleError && admin === true;
  },
}));
