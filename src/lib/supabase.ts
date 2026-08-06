// Shared backend client used across the app (Lovable Cloud).
import { supabase as typedClient } from "@/integrations/supabase/client";

export const supabase = typedClient as unknown as ReturnType<
  typeof makeLooseClient
>;

// Loose typing helper: content tables are accessed with runtime-mapped shapes.
function makeLooseClient() {
  return typedClient as unknown as {
    from: (table: string) => any;
    auth: (typeof typedClient)["auth"];
    rpc: (typeof typedClient)["rpc"];
  };
}
