import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Loads the signed-in user's single outlet campaign state.
 * - Owners receive full draft, active approved version, funding period, history, and entitled plan.
 * - Staff receive ONLY approved operational terms (zero drafts, zero financial assumptions/caps).
 * - Unauthenticated users receive 401.
 */
export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication storage is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(id, name, location, timezone, quiet_period, entitled_plan)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || !membership.outlet) {
    return NextResponse.json({ outlet: null, role: null, campaign: null });
  }

  const outletId = membership.outlet_id as string;
  const role = membership.role as "owner" | "staff";

  if (role === "staff") {
    const { data: staffTerms } = await supabase.rpc("get_staff_approved_offer", {
      p_outlet_id: outletId,
    });
    return NextResponse.json({
      role: "staff",
      outlet: membership.outlet,
      approvedOperationalTerms:
        Array.isArray(staffTerms) && staffTerms.length > 0 ? staffTerms[0] : null,
    });
  }

  const [{ data: campaign }, { data: versions }, { data: period }, { data: history }] =
    await Promise.all([
      supabase
        .from("campaigns")
        .select("*")
        .eq("outlet_id", outletId)
        .maybeSingle(),
      supabase
        .from("campaign_versions")
        .select("*")
        .eq("outlet_id", outletId)
        .order("version_number", { ascending: false }),
      supabase
        .from("funding_periods")
        .select("*")
        .eq("outlet_id", outletId)
        .order("start_date", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("campaign_history")
        .select("id, action, version_id, note, created_at")
        .eq("outlet_id", outletId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  return NextResponse.json({
    role: "owner",
    outlet: membership.outlet,
    campaign: campaign ?? null,
    versions: versions ?? [],
    fundingPeriod: period ?? null,
    history: history ?? [],
  });
}
