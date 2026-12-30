import { NextResponse, type NextRequest } from "next/server";
import { computeGuestPassStatus, hashToken } from "@/lib/passes";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

export async function GET(request: NextRequest) {
  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  const guestToken = request.headers.get("x-guest-token")?.trim();
  if (!guestToken || guestToken.length < 10) {
    return NextResponse.json({ error: "Missing pass access credential." }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { data: pass } = await admin
    .from("return_passes")
    .select(
      "id, cafe_name_snapshot, qualifying_purchase, reward_item, return_date, start_time_local, end_time_local, status, claimed_at, redeemed_at, expired_at"
    )
    .eq("guest_access_token_hash", hashToken(guestToken))
    .maybeSingle();

  if (!pass) {
    return NextResponse.json({ error: "Pass not found." }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const status = computeGuestPassStatus(
    {
      status: pass.status as "active" | "used" | "expired" | "corrected",
      return_date: pass.return_date as string,
      start_time_local: pass.start_time_local as string,
      end_time_local: pass.end_time_local as string,
    },
    new Date()
  );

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
        status: status.code,
        statusLabel: status.label,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
