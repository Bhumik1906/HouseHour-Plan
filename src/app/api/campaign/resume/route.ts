import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Storage not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
  }

  const { data: campaign, error } = await supabase.rpc("resume_campaign", {
    p_outlet_id: membership.outlet_id,
  });

  if (error) {
    const msg =
      error.message === "no_future_return_date"
        ? "No future return date remains in this funded period. Update the schedule first."
        : error.message === "insufficient_available_budget"
          ? "Available budget is too low to resume new issuance."
          : "Could not resume the offer right now.";
    return NextResponse.json(
      { error: msg },
      { status: error.code === "42501" ? 403 : 400 }
    );
  }

  return NextResponse.json({ campaign });
}
