import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "./env";

/**
 * Cookie-scoped Supabase client operating under ordinary authenticated/anon user permissions.
 * All database reads/writes respect PostgreSQL Row-Level Security (RLS).
 */
export async function createServerSupabaseClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where response cookies cannot be mutated.
          // proxy.ts handles session cookie refresh on navigation.
        }
      },
    },
  });
}

export { createServiceRoleSupabaseClient } from "./service-role";
