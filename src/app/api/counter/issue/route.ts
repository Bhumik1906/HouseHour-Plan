import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import {
  generateManualCode,
  generateOpaqueToken,
  hashSecret,
  hashToken,
} from "@/lib/passes";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const issueSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(128),
  ttlSeconds: z.number().int().min(30).max(300).optional().default(90),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id) {
    return NextResponse.json({ error: "No assigned outlet found." }, { status: 403, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = { idempotencyKey: crypto.randomUUID() };
  }

  const parsed = issueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid issue request." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const rawClaimToken = generateOpaqueToken(24);
  const rawManualCode = generateManualCode("HH");

  const { data: invitation, error } = await supabase.rpc("issue_pass_invitation", {
    p_outlet_id: membership.outlet_id,
    p_claim_token_hash: hashToken(rawClaimToken),
    p_manual_code_hash: hashSecret(rawManualCode),
    p_issue_idempotency_key: parsed.data.idempotencyKey,
    p_ttl_seconds: parsed.data.ttlSeconds,
  });

  if (error) {
    const map: Record<string, string> = {
      package_not_eligible: "Your outlet package is not eligible to issue automated return passes.",
      campaign_not_active: "No active approved return offer is running right now (it may be paused or draft).",
      no_future_return_date: "No future return date remains in this funded period.",
      insufficient_available_budget: "The reward budget cap is currently full — no further passes can be issued.",
    };
    return NextResponse.json(
      { error: map[error.message] ?? "Could not issue a return pass invitation right now." },
      { status: error.code === "42501" ? 403 : 400, headers: NO_STORE_HEADERS }
    );
  }

  const origin = new URL(request.url).origin;
  const claimUrl = `${origin}/claim/${rawClaimToken}`;
  const qrDataUrl = await QRCode.toDataURL(claimUrl, {
    margin: 4,
    width: 320,
    errorCorrectionLevel: "M",
    color: { dark: "#211B17", light: "#FFFFFF" },
  });

  return NextResponse.json(
    {
      invitation: {
        id: invitation.id,
        returnDate: invitation.return_date,
        startTimeLocal: invitation.start_time_local,
        endTimeLocal: invitation.end_time_local,
        qualifyingPurchase: invitation.qualifying_purchase,
        rewardItem: invitation.reward_item,
        expiresAt: invitation.expires_at,
        cafeName: (membership.outlet as unknown as { name: string })?.name ?? "",
      },
      claimUrl,
      manualCode: rawManualCode,
      qrDataUrl,
    },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}
