import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { hashSecret, hashToken, normalizeManualCode } from "@/lib/passes";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const redeemSchema = z.object({
  code: z.string().trim().min(4).max(160),
  idempotencyKey: z.string().trim().min(8).max(128),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ outcome: "service_unavailable", error: "Service unavailable." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ outcome: "unauthorized", error: "Authentication required." }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id) {
    return NextResponse.json({ outcome: "wrong_outlet", error: "No assigned outlet." }, { status: 403, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ outcome: "invalid", error: "Invalid request payload." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ outcome: "invalid", error: "Missing pass code or confirmation key." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const raw = parsed.data.code.trim();
  const extracted = raw.startsWith("HH-R:") ? raw.slice(5) : raw;
  const isManual = /^[A-Z0-9-]{4,14}$/i.test(extracted);
  const hash = isManual
    ? hashSecret(normalizeManualCode(extracted))
    : hashToken(extracted);

  const { data: redeemed, error } = await supabase.rpc("redeem_return_pass", {
    p_outlet_id: membership.outlet_id,
    p_redeem_hash: hash,
    p_redeem_idempotency_key: parsed.data.idempotencyKey,
  });

  if (error) {
    const messages: Record<string, { outcome: string; status: number; msg: string }> = {
      invalid_pass_code: { outcome: "invalid", status: 404, msg: "Pass code not recognised." },
      wrong_outlet: { outcome: "wrong_outlet", status: 403, msg: "This pass belongs to another café." },
      already_used: { outcome: "already_used", status: 409, msg: "Already redeemed. Do not serve a second reward." },
      too_early: { outcome: "too_early", status: 400, msg: "Too early — this pass window is not open yet." },
      pass_expired: { outcome: "expired", status: 400, msg: "Pass expired — the return window has ended." },
      staff_permission_required: { outcome: "unauthorized", status: 403, msg: "Staff permission required." },
    };
    const mapped = messages[error.message] ?? {
      outcome: "service_unavailable",
      status: 500,
      msg: "Could not confirm redemption. Checking status before trying again is safe.",
    };
    return NextResponse.json(
      { outcome: mapped.outcome, error: mapped.msg },
      { status: mapped.status, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      outcome: "redeemed",
      pass: {
        rewardItem: redeemed.reward_item,
        qualifyingPurchase: redeemed.qualifying_purchase,
        cafeName: redeemed.cafe_name_snapshot,
        redeemedAt: redeemed.redeemed_at,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
