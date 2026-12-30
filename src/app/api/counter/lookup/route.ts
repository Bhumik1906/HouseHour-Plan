import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { hashSecret, hashToken, normalizeManualCode } from "@/lib/passes";
import { createServerSupabaseClient, createServiceRoleSupabaseClient } from "@/lib/supabase/server";

const lookupSchema = z.object({
  code: z.string().trim().min(4).max(160),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

// Bounded per-instance rate limiter for manual code lookups (anti-enumeration).
const attempts = new Map<string, { count: number; resetAt: number }>();

function checkLookupLimit(key: string): boolean {
  const now = Date.now();
  const cur = attempts.get(key);
  if (!cur || cur.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (cur.count >= 25) return false;
  cur.count += 1;
  return true;
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const admin = createServiceRoleSupabaseClient();
  if (!supabase || !admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: NO_STORE_HEADERS });
  }

  if (!checkLookupLimit(user.id)) {
    return NextResponse.json(
      { outcome: "rate_limited", message: "Too many code checks. Wait a few minutes and try again." },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id) {
    return NextResponse.json({ error: "No assigned outlet." }, { status: 403, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { outcome: "invalid", message: "Enter or scan a valid pass code." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const raw = parsed.data.code.trim();
  const extracted = raw.startsWith("HH-R:") ? raw.slice(5) : raw;
  const tokenHash = hashToken(extracted);
  const manualHash = hashSecret(normalizeManualCode(extracted));

  const { data: pass } = await admin
    .from("return_passes")
    .select(
      "id, outlet_id, cafe_name_snapshot, qualifying_purchase, reward_item, return_date, start_time_local, end_time_local, status, redeemed_at"
    )
    .or(`redeem_token_hash.eq.${tokenHash},manual_redeem_code_hash.eq.${manualHash}`)
    .maybeSingle();

  if (!pass) {
    return NextResponse.json(
      { outcome: "invalid", message: "Pass code not recognised. Check the code or ask the guest to reopen their pass." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  if (pass.outlet_id !== membership.outlet_id) {
    return NextResponse.json(
      { outcome: "wrong_outlet", message: "This pass belongs to a different café outlet." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const summary = {
    cafeName: pass.cafe_name_snapshot,
    qualifyingPurchase: pass.qualifying_purchase,
    rewardItem: pass.reward_item,
    returnDate: pass.return_date,
    startTimeLocal: pass.start_time_local,
    endTimeLocal: pass.end_time_local,
  };

  if (pass.status === "used") {
    return NextResponse.json(
      { outcome: "already_used", message: "This pass has already been redeemed.", pass: summary },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  if (pass.status === "corrected") {
    return NextResponse.json(
      { outcome: "invalid", message: "This pass was closed by an owner correction.", pass: summary },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const nowMs = Date.now();
  const startMs = new Date(`${pass.return_date}T${pass.start_time_local}:00+05:30`).getTime();
  const endMs = new Date(`${pass.return_date}T${pass.end_time_local}:00+05:30`).getTime();

  if (pass.status === "expired" || nowMs >= endMs) {
    return NextResponse.json(
      { outcome: "expired", message: "This pass window has ended and is expired.", pass: summary },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  if (nowMs < startMs) {
    return NextResponse.json(
      { outcome: "too_early", message: "This pass is not open yet. Ask the guest to return inside the listed window.", pass: summary },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    { outcome: "ready", message: "Ready to redeem once qualifying payment is verified.", pass: summary },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
