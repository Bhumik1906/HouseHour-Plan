import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

/**
 * Retry-safe expiry reconciliation endpoint for authorized cron/operator runs.
 * Protected by server-only RECONCILE_SECRET header — never public.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.RECONCILE_SECRET?.trim();
  const provided = request.headers.get("x-reconcile-secret")?.trim();

  if (!expected || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  const { data: expiredCount, error } = await admin.rpc("reconcile_expired_passes");
  if (error) {
    return NextResponse.json({ error: "Reconciliation failed." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, expiredCount: Number(expiredCount ?? 0) });
}
