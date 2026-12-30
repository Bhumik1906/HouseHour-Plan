import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceConfig } from "./env";

/**
 * Server-only privileged Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Does not import next/headers so it is safe to use in server routes, CLI scripts, and tests.
 */
export function createServiceRoleSupabaseClient() {
  const config = getSupabaseServiceConfig();
  if (!config) {
    return null;
  }

  return createClient(config.url, config.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
