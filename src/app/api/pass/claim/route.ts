import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  generateManualCode,
  generateOpaqueToken,
  hashSecret,
  hashToken,
  normalizeManualCode,
} from "@/lib/passes";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

const claimSchema = z.object({
  token: z.string().trim().min(4).max(160),
  confirmedVersionId: z.string().uuid(),
  confirmedReturnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  idempotencyKey: z.string().trim().min(8).max(128),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

export async function POST(request: NextRequest) {
  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = claimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Missing confirmation details." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const raw = parsed.data.token.trim();
  const isManual = /^[A-Z0-9-]{4,14}$/i.test(raw);
  const claimHash = isManual
    ? hashSecret(normalizeManualCode(raw))
    : hashToken(raw);

  // Separate credentials: durable guest access vs staff-facing redemption token
  const rawGuestAccess = generateOpaqueToken(24);
  const rawRedeemToken = generateOpaqueToken(24);
  const rawManualRedeem = generateManualCode("RD");

  const { data: pass, error } = await admin.rpc("claim_pass_invitation", {
    p_claim_token_hash: claimHash,
    p_confirmed_version_id: parsed.data.confirmedVersionId,
    p_confirmed_return_date: parsed.data.confirmedReturnDate,
    p_guest_access_token_hash: hashToken(rawGuestAccess),
    p_redeem_token_hash: hashToken(rawRedeemToken),
    p_manual_redeem_code_hash: hashSecret(rawManualRedeem),
    p_claim_idempotency_key: parsed.data.idempotencyKey,
  });

  if (error) {
    const messages: Record<string, { status: number; msg: string }> = {
      invitation_invalid: { status: 404, msg: "This invitation code is not valid." },
      invitation_already_claimed: { status: 409, msg: "This invitation was already claimed." },
      invitation_expired: { status: 410, msg: "This 90-second invitation expired. Please ask counter staff to reissue one." },
      invitation_not_active: { status: 410, msg: "This invitation is no longer active." },
      campaign_paused_or_inactive: { status: 409, msg: "This offer is paused right now. New passes cannot be saved." },
      offer_terms_changed: { status: 409, msg: "The offer terms were updated. Refresh to review the latest terms before saving." },
      return_date_changed: { status: 409, msg: "The return date changed (for example, past midnight IST). Refresh to confirm the new date." },
      insufficient_available_budget: { status: 409, msg: "All funded passes for this period have been claimed." },
      no_future_return_date: { status: 409, msg: "No future return date remains in this funded period." },
    };
    const mapped = messages[error.message] ?? {
      status: 500,
      msg: "Could not save your pass right now. Please try again.",
    };
    return NextResponse.json({ error: mapped.msg }, { status: mapped.status, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json(
    {
      pass: {
        id: pass.id,
        cafeName: pass.cafe_name_snapshot,
        qualifyingPurchase: pass.qualifying_purchase,
        rewardItem: pass.reward_item,
        returnDate: pass.return_date,
        startTimeLocal: pass.start_time_local,
        endTimeLocal: pass.end_time_local,
        status: pass.status,
      },
      // Returned ONCE on claim; stored only in this guest's browser (separate from redemption credential)
      guestAccessToken: rawGuestAccess,
      redeemQrPayload: `HH-R:${rawRedeemToken}`,
      manualRedeemCode: rawManualRedeem,
    },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}
