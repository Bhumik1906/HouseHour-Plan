import type { NormalizedPilotEnquiry } from "./pilot-validation";
import { createServiceRoleSupabaseClient } from "./supabase/service-role";

export type PilotStoreResult =
  | { ok: true; id: string; duplicate: boolean }
  | { ok: false; code: "not_configured" | "storage_error" };

export interface PilotStoreAdapter {
  save(
    enquiry: NormalizedPilotEnquiry,
    meta: { environment: "local" | "test" | "preview" | "production"; isSynthetic: boolean }
  ): Promise<PilotStoreResult>;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkPilotRateLimit(
  key: string,
  limit = 6,
  windowMs = 10 * 60 * 1000,
  now = Date.now()
): { allowed: boolean; retryAfterSec: number } {
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetPilotRateLimitForTests(): void {
  rateBuckets.clear();
}

export const supabasePilotStore: PilotStoreAdapter = {
  async save(enquiry, meta) {
    const client = createServiceRoleSupabaseClient();
    if (!client) {
      return { ok: false, code: "not_configured" };
    }

    const { data: existingByKey, error: lookupErr } = await client
      .from("pilot_enquiries")
      .select("id")
      .eq("idempotency_key", enquiry.idempotencyKey)
      .maybeSingle();

    if (lookupErr) {
      return { ok: false, code: "storage_error" };
    }

    if (existingByKey?.id) {
      return { ok: true, id: existingByKey.id as string, duplicate: true };
    }

    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: recentDuplicate, error: dupErr } = await client
      .from("pilot_enquiries")
      .select("id")
      .eq("contact_normalized", enquiry.contactNormalized)
      .eq("plan", enquiry.plan)
      .gte("created_at", fifteenMinutesAgo)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dupErr) {
      return { ok: false, code: "storage_error" };
    }

    if (recentDuplicate?.id) {
      return { ok: true, id: recentDuplicate.id as string, duplicate: true };
    }

    const { data: inserted, error: insertErr } = await client
      .from("pilot_enquiries")
      .insert({
        idempotency_key: enquiry.idempotencyKey,
        cafe_name: enquiry.cafeName,
        contact_method: enquiry.contactMethod,
        contact_normalized: enquiry.contactNormalized,
        plan: enquiry.plan,
        quiet_period: enquiry.quietPeriod,
        environment: meta.environment,
        is_synthetic: meta.isSynthetic,
      })
      .select("id")
      .single();

    if (insertErr) {
      if (insertErr.code === "23505") {
        const { data: retryRow } = await client
          .from("pilot_enquiries")
          .select("id")
          .eq("idempotency_key", enquiry.idempotencyKey)
          .maybeSingle();
        if (retryRow?.id) {
          return { ok: true, id: retryRow.id as string, duplicate: true };
        }
      }
      return { ok: false, code: "storage_error" };
    }

    return { ok: true, id: inserted.id as string, duplicate: false };
  },
};
